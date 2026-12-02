import { beforeEach, describe, expect, it, vi } from 'vitest';

// Faux BullMQ / Redis : on récupère la fonction "processeur" du worker pour l'appeler directement
const h = vi.hoisted(() => {
  class UnrecoverableError extends Error {}
  return {
    UnrecoverableError,
    state: { processor: undefined as undefined | ((job: unknown) => Promise<void>) },
    sendMail: vi.fn(),
  };
});

vi.mock('ioredis', () => ({ Redis: class {} }));
vi.mock('bullmq', () => ({
  UnrecoverableError: h.UnrecoverableError,
  Queue: class {
    add = vi.fn();
  },
  Worker: class {
    constructor(_name: string, processor: (job: unknown) => Promise<void>) {
      h.state.processor = processor;
    }
    on() {
      return this;
    }
  },
}));
vi.mock('../lib/mailer.js', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../lib/mailer.js')>()),
  getEmailTransporter: () => ({ sendMail: h.sendMail }),
}));

import { startVerificationEmailWorker } from '../queues/checkEmail.queue.js';

const job = {
  data: {
    recipientEmail: 'ana@test.fr',
    nom: 'Test',
    prenom: 'Ana',
    tokenOrCode: 'http://localhost/verify',
  },
};

beforeEach(() => {
  h.sendMail.mockReset();
  startVerificationEmailWorker();
});

describe('worker e-mail de vérification', () => {
  it('envoie le mail au bon destinataire', async () => {
    h.sendMail.mockResolvedValue({});
    await h.state.processor!(job);

    expect(h.sendMail).toHaveBeenCalledTimes(1);
    expect(h.sendMail.mock.calls[0]![0]).toMatchObject({
      to: 'ana@test.fr',
      subject: 'Verify your email',
    });
  });

  it('erreur temporaire : relance l’erreur telle quelle (BullMQ réessaiera)', async () => {
    const err = Object.assign(new Error('timeout'), { code: 'ETIMEDOUT' });
    h.sendMail.mockRejectedValue(err);

    await expect(h.state.processor!(job)).rejects.toBe(err);
  });

  it('erreur permanente : UnrecoverableError (plus de nouvelle tentative)', async () => {
    h.sendMail.mockRejectedValue(Object.assign(new Error('mailbox'), { responseCode: 550 }));

    await expect(h.state.processor!(job)).rejects.toBeInstanceOf(h.UnrecoverableError);
  });
});
