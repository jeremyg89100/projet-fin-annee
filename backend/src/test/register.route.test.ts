<<<<<<< HEAD
import request from 'supertest';
import { beforeEach, describe, expect, it, vi } from 'vitest';

// --- Aucun accès à la vraie base : prisma est mocké, et le client généré est remplacé
// par un faux (voir alias dans vitest.config.ts) => pas besoin de `prisma generate` ---
vi.mock('../lib/prisma.js', () => ({
=======
import request from "supertest";
import { beforeEach, describe, expect, it, vi } from "vitest";

// --- Aucun accès réseau : base, Redis/BullMQ mockés ; client généré remplacé par un faux
// (voir alias dans vitest.config.ts) => pas besoin de `prisma generate` ni de Redis ---
vi.mock("../lib/prisma.js", () => ({
>>>>>>> e88ccea5519e39e413819392062c9ae692191b97
  prisma: {
    user: {
      findUnique: vi.fn(),
      create: vi.fn(),
    },
<<<<<<< HEAD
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
=======
    twoFactorChallenge: {
      create: vi.fn(),
    },
  },
}));

vi.mock("../queues/checkEmail.queue.js", () => ({
  verificationEmailQueue: { add: vi.fn() },
}));

import { PrismaClientKnownRequestError } from "./mocks/prismaClient.js";
import { app } from "../app.js";
import { prisma } from "../lib/prisma.js";
import { verificationEmailQueue } from "../queues/checkEmail.queue.js";

const findUnique = vi.mocked(prisma.user.findUnique);
const create = vi.mocked(prisma.user.create);
const queueAdd = vi.mocked(verificationEmailQueue.add);

const body = {
  email: "Ana@Test.fr",
  firstName: "Ana",
  lastName: "Test",
  password: "motdepasse123",
};

const createdUser = {
  id: "uuid-1",
  email: "ana@test.fr",
  firstName: "Ana",
  lastName: "Test",
>>>>>>> e88ccea5519e39e413819392062c9ae692191b97
};

beforeEach(() => {
  vi.resetAllMocks();
});

<<<<<<< HEAD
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
=======
describe("GET /health", () => {
  it("répond ok", async () => {
    const res = await request(app).get("/health");
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ status: "ok" });
  });
});

describe("POST /api/v1/auth/register", () => {
  it("201 : crée le compte, email normalisé, mot de passe haché", async () => {
    findUnique.mockImplementation((async ({ where }: any) => {
      if (where.email) return null;
      if (where.id) return createdUser;
      return null;
    }) as any);
    create.mockResolvedValue(createdUser as never);

    const res = await request(app).post("/api/v1/auth/register").send(body);

    expect(res.status).toBe(201);
    expect(res.body.message).toBe(
      "Compte créé avec succès. Un lien de vérification a été envoyé.",
    );
    expect(res.body.user).not.toHaveProperty("passwordHash");

    const data = create.mock.calls[0]![0].data;
    expect(data.email).toBe("ana@test.fr"); // mis en minuscules
>>>>>>> e88ccea5519e39e413819392062c9ae692191b97
    expect(data.passwordHash).not.toBe(body.password); // jamais en clair
    expect(data.passwordHash).toMatch(/^\$argon2/);
  });

<<<<<<< HEAD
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
=======
  it("201 : met l’e-mail de vérification dans la file", async () => {
    findUnique.mockImplementation((async ({ where }: any) => {
      if (where.email) return null;
      if (where.id) return createdUser;
      return null;
    }) as any);
    create.mockResolvedValue(createdUser as never);

    await request(app).post("/api/v1/auth/register").send(body);

    expect(queueAdd).toHaveBeenCalledTimes(1);
    const [jobName, jobData] = queueAdd.mock.calls[0]!;
    expect(jobName).toBe("send-verification-email");
    expect(jobData).toMatchObject({
      recipientEmail: "ana@test.fr",
      nom: "Test",
      prenom: "Ana",
    });
    expect(jobData.tokenOrCode).toContain("/verify-2fa?token=");
  });

  it("201 quand même si la file (Redis) est en panne", async () => {
    findUnique.mockImplementation((async ({ where }: any) => {
      if (where.email) return null;
      if (where.id) return createdUser;
      return null;
    }) as any);
    create.mockResolvedValue(createdUser as never);
    queueAdd.mockRejectedValue(new Error("Redis injoignable"));
    const spy = vi.spyOn(console, "error").mockImplementation(() => {});

    const res = await request(app).post("/api/v1/auth/register").send(body);

    expect(res.status).toBe(201);
    spy.mockRestore();
  });

  it("400 : données invalides, rien n’est écrit ni mis en file", async () => {
    const res = await request(app)
      .post("/api/v1/auth/register")
      .send({ ...body, password: "court" });

    expect(res.status).toBe(400);
    expect(res.body.error).toBe("Données d’inscription invalides");
    expect(findUnique).not.toHaveBeenCalled();
    expect(create).not.toHaveBeenCalled();
    expect(queueAdd).not.toHaveBeenCalled();
  });

  it("409 : email déjà utilisé (détecté avant la création)", async () => {
    findUnique.mockResolvedValue({ id: "uuid-1" } as never);

    const res = await request(app).post("/api/v1/auth/register").send(body);

    expect(res.status).toBe(409);
    expect(create).not.toHaveBeenCalled();
    expect(queueAdd).not.toHaveBeenCalled();
  });

  it("409 : conflit simultané (erreur Prisma P2002)", async () => {
    findUnique.mockImplementation((async ({ where }: any) => {
      if (where.email) return null;
      if (where.id) return createdUser;
      return null;
    }) as any);
    create.mockRejectedValue(
      new PrismaClientKnownRequestError("dup", { code: "P2002" }),
    );

    const res = await request(app).post("/api/v1/auth/register").send(body);

    expect(res.status).toBe(409);
    expect(res.body.error).toBe("Cette adresse email est déjà utilisée");
  });

  it("500 : erreur inattendue", async () => {
    findUnique.mockRejectedValue(new Error("base injoignable"));
    const spy = vi.spyOn(console, "error").mockImplementation(() => {});

    const res = await request(app).post("/api/v1/auth/register").send(body);
>>>>>>> e88ccea5519e39e413819392062c9ae692191b97

    expect(res.status).toBe(500);
    spy.mockRestore();
  });
});
