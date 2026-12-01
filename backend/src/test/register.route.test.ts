import request from 'supertest';
import { beforeEach, describe, expect, it, vi } from 'vitest';

// --- Aucun accès à la vraie base : prisma est mocké, et le client généré est remplacé
// par un faux (voir alias dans vitest.config.ts) => pas besoin de `prisma generate` ---
vi.mock('../lib/prisma.js', () => ({
  prisma: {
    user: {
      findUnique: vi.fn(),
      create: vi.fn(),
    },
  },
}));

import { PrismaClientKnownRequestError } from './mocks/prismaClient.js';
import { app } from '../app.js';
import { prisma } from '../lib/prisma.js';

const findUnique = vi.mocked(prisma.user.findUnique);
const create = vi.mocked(prisma.user.create);

const body = {
  email: 'Ana@Test.fr',
  firstName: 'Ana',
  lastName: 'Test',
  password: 'motdepasse123',
};

beforeEach(() => {
  vi.resetAllMocks();
});

describe('GET /health', () => {
  it('répond ok', async () => {
    const res = await request(app).get('/health');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ status: 'ok' });
  });
});

describe('POST /api/auth/register', () => {
  it('201 : crée le compte, email normalisé, mot de passe haché', async () => {
    findUnique.mockResolvedValue(null);
    create.mockResolvedValue({ id: 'uuid-1', email: 'ana@test.fr' } as never);

    const res = await request(app).post('/api/auth/register').send(body);

    expect(res.status).toBe(201);
    expect(res.body.message).toBe('Compte créé avec succès');
    expect(res.body.user).not.toHaveProperty('passwordHash');

    const data = create.mock.calls[0]![0].data;
    expect(data.email).toBe('ana@test.fr'); // mis en minuscules
    expect(data.passwordHash).not.toBe(body.password); // jamais en clair
    expect(data.passwordHash).toMatch(/^\$argon2/);
  });

  it('400 : données invalides, rien n’est écrit en base', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({ ...body, password: 'court' });

    expect(res.status).toBe(400);
    expect(res.body.error).toBe('Données d’inscription invalides');
    expect(findUnique).not.toHaveBeenCalled();
    expect(create).not.toHaveBeenCalled();
  });

  it('409 : email déjà utilisé (détecté avant la création)', async () => {
    findUnique.mockResolvedValue({ id: 'uuid-1' } as never);

    const res = await request(app).post('/api/auth/register').send(body);

    expect(res.status).toBe(409);
    expect(create).not.toHaveBeenCalled();
  });

  it('409 : conflit simultané (erreur Prisma P2002)', async () => {
    findUnique.mockResolvedValue(null);
    create.mockRejectedValue(
      new PrismaClientKnownRequestError('dup', { code: 'P2002' }),
    );

    const res = await request(app).post('/api/auth/register').send(body);

    expect(res.status).toBe(409);
    expect(res.body.error).toBe('Cette adresse email est déjà utilisée');
  });

  it('500 : erreur inattendue', async () => {
    findUnique.mockRejectedValue(new Error('base injoignable'));
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {});

    const res = await request(app).post('/api/auth/register').send(body);

    expect(res.status).toBe(500);
    spy.mockRestore();
  });
});
