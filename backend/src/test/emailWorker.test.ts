import { beforeEach, describe, expect, it, vi } from "vitest";

const h = vi.hoisted(() => {
  class UnrecoverableError extends Error {}
  return {
    UnrecoverableError,
    state: {
      processor: undefined as undefined | ((job: unknown) => Promise<void>),
    },
    sendMail: vi.fn(),
  };
});

vi.mock("ioredis", () => ({ Redis: class {} }));
vi.mock("bullmq", () => ({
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

vi.mock("../lib/mailer.js", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../lib/mailer.js")>()),
  getEmailTransporter: () => ({ sendMail: h.sendMail }),
}));

import { startVerificationEmailWorker } from "../queues/checkEmail.queue.js";

beforeEach(() => {
  h.sendMail.mockReset();
  startVerificationEmailWorker();
});

describe("worker e-mail de vérification", () => {
  it("envoie le mail de vérification d’inscription (REGISTER)", async () => {
    h.sendMail.mockResolvedValue({});

    await h.state.processor!({
      name: "send-verification-email",
      data: {
        recipientEmail: "ana@test.fr",
        nom: "Test",
        prenom: "Ana",
        tokenOrCode: "http://localhost/verify",
        type: "REGISTER",
      },
    });

    expect(h.sendMail).toHaveBeenCalledTimes(1);
    expect(h.sendMail.mock.calls[0]![0]).toMatchObject({
      to: "ana@test.fr",
      subject: "Vérifiez votre adresse email",
    });
  });

  it("envoie le mail de mot de passe oublié (FORGOT_PASSWORD)", async () => {
    h.sendMail.mockResolvedValue({});

    await h.state.processor!({
      name: "send-reset-password-email",
      data: {
        recipientEmail: "ana@test.fr",
        nom: "Test",
        prenom: "Ana",
        tokenOrCode: "http://localhost/reset",
        type: "FORGOT_PASSWORD",
      },
    });

    expect(h.sendMail).toHaveBeenCalledTimes(1);
    expect(h.sendMail.mock.calls[0]![0]).toMatchObject({
      to: "ana@test.fr",
      subject: "Réinitialisation de votre mot de passe",
    });
  });

  it("envoie le mail de code de vérification 2FA (2FA)", async () => {
    h.sendMail.mockResolvedValue({});

    await h.state.processor!({
      name: "send-2fa-code",
      data: {
        recipientEmail: "ana@test.fr",
        nom: "Test",
        prenom: "Ana",
        tokenOrCode: "654321",
        type: "2FA",
      },
    });

    expect(h.sendMail).toHaveBeenCalledTimes(1);
    expect(h.sendMail.mock.calls[0]![0]).toMatchObject({
      to: "ana@test.fr",
      subject: "Votre code de vérification 2FA",
    });
    expect(h.sendMail.mock.calls[0]![0].html).toContain("654321");
  });

  it("erreur temporaire : relance l’erreur telle quelle (BullMQ réessaiera)", async () => {
    const err = Object.assign(new Error("timeout"), { code: "ETIMEDOUT" });
    h.sendMail.mockRejectedValue(err);

    const job = {
      name: "send-verification-email",
      data: {
        recipientEmail: "ana@test.fr",
        nom: "Test",
        prenom: "Ana",
        tokenOrCode: "xyz",
      },
    };

    await expect(h.state.processor!(job)).rejects.toBe(err);
  });

  it("erreur permanente : UnrecoverableError (plus de nouvelle tentative)", async () => {
    h.sendMail.mockRejectedValue(
      Object.assign(new Error("mailbox"), { responseCode: 550 }),
    );

    const job = {
      name: "send-verification-email",
      data: {
        recipientEmail: "ana@test.fr",
        nom: "Test",
        prenom: "Ana",
        tokenOrCode: "xyz",
      },
    };

    await expect(h.state.processor!(job)).rejects.toBeInstanceOf(
      h.UnrecoverableError,
    );
  });
});
