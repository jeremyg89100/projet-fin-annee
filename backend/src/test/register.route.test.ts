import request from 'supertest';
import { beforeEach, describe, expect, it, vi } from 'vitest';

// --- Aucun accès réseau : base, Redis/BullMQ mockés ; client généré remplacé par un faux
// (voir alias dans vitest.config.ts) => pas besoin de `prisma generate` ni de Redis ---
vi.mock('../lib/prisma.js', () => ({
  prisma: {
    user: {
      findUnique: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
    },
    twoFactorChallenge: {
      create: vi.fn(),
      findFirst: vi.fn(),
      update: vi.fn(),
    },
    accessLog: {
      create: vi.fn(),
    },
  },
}));

vi.mock('../queues/checkEmail.queue.js', () => ({
  verificationEmailQueue: { add: vi.fn() },
}));

import { PrismaClientKnownRequestError } from './mocks/prismaClient.js';
import { app } from '../app.js';
import { prisma } from '../lib/prisma.js';
import { verificationEmailQueue } from '../queues/checkEmail.queue.js';
import { AuthService } from '../auth/auth.service.js';
import { AuthController } from '../auth/auth.controller.js';
import { UserService } from '../user/user.service.js';
import { UserController, type AuthenticatedRequest } from '../user/user.controller.js';

const findUniqueUser = vi.mocked(prisma.user.findUnique);
const createUser = vi.mocked(prisma.user.create);
const createChallengeRecord = vi.mocked(prisma.twoFactorChallenge.create);
const enqueueVerificationEmail = vi.mocked(verificationEmailQueue.add);

const registrationInput = {
  email: 'Ana@Test.fr',
  firstName: 'Ana',
  lastName: 'Test',
  password: 'motdepasse123',
};

const persistedUser = {
  id: 'uuid-1',
  email: 'ana@test.fr',
  firstName: 'Ana',
  lastName: 'Test',
  role: 'USER',
  isEmailVerified: false,
  createdAt: new Date('2026-01-01T00:00:00.000Z'),
};

function createMockResponse() {
  const responseState: { statusCode: number; body: unknown } = {
    statusCode: 200,
    body: undefined,
  };

  const mockResponse = {
    status(statusCode: number) {
      responseState.statusCode = statusCode;
      return this;
    },
    json(payload: unknown) {
      responseState.body = payload;
      return this;
    },
  };

  return { mockResponse, responseState };
}

beforeEach(() => {
  vi.resetAllMocks();
});

describe('GET /health', () => {
  it('répond ok', async () => {
    const response = await request(app).get('/health');
    expect(response.status).toBe(200);
    expect(response.body).toEqual({ status: 'ok' });
  });
});

describe('POST /api/auth/register', () => {
  it('201 : crée le compte, normalise l’email, hache le mot de passe et masque passwordHash', async () => {
    findUniqueUser
      .mockResolvedValueOnce(null)
      .mockResolvedValueOnce({ ...persistedUser, passwordHash: '$argon2id$hash' } as never);
    createUser.mockResolvedValue(persistedUser as never);
    createChallengeRecord.mockResolvedValue({ id: 'challenge-1' } as never);
    enqueueVerificationEmail.mockResolvedValue({} as never);

    const response = await request(app).post('/api/auth/register').send(registrationInput);

    expect(response.status).toBe(201);
    expect(response.body.message).toBe(
      'Compte créé avec succès. Un lien de vérification a été envoyé.',
    );
    expect(response.body.user).not.toHaveProperty('passwordHash');

    const createArgs = createUser.mock.calls[0]![0];
    expect(createArgs.data.email).toBe('ana@test.fr');
    expect(createArgs.data.passwordHash).not.toBe(registrationInput.password);
    expect(createArgs.data.passwordHash).toMatch(/^\$argon2/);
  });

  it('201 : crée un challenge et met l’e-mail de vérification dans la file', async () => {
    findUniqueUser
      .mockResolvedValueOnce(null)
      .mockResolvedValueOnce({ ...persistedUser, passwordHash: '$argon2id$hash' } as never);
    createUser.mockResolvedValue(persistedUser as never);
    createChallengeRecord.mockResolvedValue({ id: 'challenge-1' } as never);
    enqueueVerificationEmail.mockResolvedValue({} as never);

    const response = await request(app).post('/api/auth/register').send(registrationInput);

    expect(response.status).toBe(201);
    expect(createChallengeRecord).toHaveBeenCalledTimes(1);
    expect(enqueueVerificationEmail).toHaveBeenCalledTimes(1);

    const [jobName, jobPayload] = enqueueVerificationEmail.mock.calls[0]!;
    expect(jobName).toBe('send-verification-email');
    expect(jobPayload).toMatchObject({
      recipientEmail: 'ana@test.fr',
      nom: 'Test',
      prenom: 'Ana',
    });
    expect(typeof jobPayload.tokenOrCode).toBe('string');
    expect(jobPayload.tokenOrCode).toContain('/verify-2fa?token=');
  });

  it('201 quand même si BullMQ échoue (envoi non bloquant dans createChallenge)', async () => {
    findUniqueUser
      .mockResolvedValueOnce(null)
      .mockResolvedValueOnce({ ...persistedUser, passwordHash: '$argon2id$hash' } as never);
    createUser.mockResolvedValue(persistedUser as never);
    createChallengeRecord.mockResolvedValue({ id: 'challenge-1' } as never);
    enqueueVerificationEmail.mockRejectedValue(new Error('Redis injoignable'));
    const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

    const response = await request(app).post('/api/auth/register').send(registrationInput);

    expect(response.status).toBe(201);
    consoleSpy.mockRestore();
  });

  it('400 : données invalides, rien n’est écrit ni mis en file', async () => {
    const response = await request(app)
      .post('/api/auth/register')
      .send({ ...registrationInput, password: 'court' });

    expect(response.status).toBe(400);
    expect(response.body.error).toBe('Données d’inscription invalides');
    expect(findUniqueUser).not.toHaveBeenCalled();
    expect(createUser).not.toHaveBeenCalled();
    expect(enqueueVerificationEmail).not.toHaveBeenCalled();
  });

  it('409 : email déjà utilisé (détecté avant la création)', async () => {
    findUniqueUser.mockResolvedValueOnce({ id: 'uuid-1' } as never);

    const response = await request(app).post('/api/auth/register').send(registrationInput);

    expect(response.status).toBe(409);
    expect(response.body).toEqual({
      error: 'Un compte existe déjà avec cette adresse email',
    });
    expect(createUser).not.toHaveBeenCalled();
    expect(enqueueVerificationEmail).not.toHaveBeenCalled();
  });

  it('500 : conflit simultané Prisma P2002 non intercepté en 409 par AuthController', async () => {
    findUniqueUser.mockResolvedValueOnce(null);
    createUser.mockRejectedValueOnce(
      new PrismaClientKnownRequestError('Unique constraint failed', { code: 'P2002' }),
    );
    const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

    const response = await request(app).post('/api/auth/register').send(registrationInput);

    expect(response.status).toBe(500);
    consoleSpy.mockRestore();
  });

  it('500 : erreur inattendue', async () => {
    findUniqueUser.mockRejectedValueOnce(new Error('base injoignable'));
    const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

    const response = await request(app).post('/api/auth/register').send(registrationInput);

    expect(response.status).toBe(500);
    consoleSpy.mockRestore();
  });

  it('AuthService.register : crée l’utilisateur et déclenche le challenge', async () => {
    findUniqueUser
      .mockResolvedValueOnce(null)
      .mockResolvedValueOnce({ ...persistedUser, passwordHash: '$argon2id$hash' } as never);
    createUser.mockResolvedValue(persistedUser as never);
    createChallengeRecord.mockResolvedValue({ id: 'challenge-1' } as never);
    enqueueVerificationEmail.mockResolvedValue({} as never);

    const result = await AuthService.register(registrationInput);

    expect(result).toEqual(persistedUser);
    expect(enqueueVerificationEmail).toHaveBeenCalledTimes(1);
  });

  it('AuthController.registerHandler : répond 201 avec le message et l’utilisateur', async () => {
    findUniqueUser
      .mockResolvedValueOnce(null)
      .mockResolvedValueOnce({ ...persistedUser, passwordHash: '$argon2id$hash' } as never);
    createUser.mockResolvedValue(persistedUser as never);
    createChallengeRecord.mockResolvedValue({ id: 'challenge-1' } as never);
    enqueueVerificationEmail.mockResolvedValue({} as never);

    const mockRequest = { body: registrationInput } as never;
    const { mockResponse, responseState } = createMockResponse();
    const nextMock = vi.fn();

    await AuthController.registerHandler(mockRequest, mockResponse as never, nextMock);

    expect(nextMock).not.toHaveBeenCalled();
    expect(responseState.statusCode).toBe(201);
    expect(responseState.body).toEqual({
      message: 'Compte créé avec succès. Un lien de vérification a été envoyé.',
      user: persistedUser,
    });
  });
});

describe('UserService & UserController (GET /dashboard)', () => {
  it('UserService.findUserProfileById : retourne le profil attendu depuis Prisma', async () => {
    findUniqueUser.mockResolvedValue({
      email: 'ana@test.fr',
      firstName: 'Ana',
      lastName: 'Test',
    } as never);

    const userService = new UserService();
    const profile = await userService.findUserProfileById('uuid-1');

    expect(findUniqueUser).toHaveBeenCalledTimes(1);
    expect(profile).toEqual({
      email: 'ana@test.fr',
      firstName: 'Ana',
      lastName: 'Test',
    });
  });

  it('UserController.getDashboard : 401 si userId est absent', async () => {
    const userService = new UserService();
    const userController = new UserController(userService);
    const mockRequest = {} as AuthenticatedRequest;
    const { mockResponse, responseState } = createMockResponse();

    await userController.getDashboard(mockRequest, mockResponse as never);

    expect(responseState.statusCode).toBe(401);
    expect(responseState.body).toEqual({ message: 'Utilisateur non authentifié' });
    expect(findUniqueUser).not.toHaveBeenCalled();
  });

  it('UserController.getDashboard : 404 si l’utilisateur est introuvable', async () => {
    findUniqueUser.mockResolvedValue(null);

    const userService = new UserService();
    const userController = new UserController(userService);
    const mockRequest = { userId: 'uuid-inexistant' } as AuthenticatedRequest;
    const { mockResponse, responseState } = createMockResponse();

    await userController.getDashboard(mockRequest, mockResponse as never);

    expect(responseState.statusCode).toBe(404);
    expect(responseState.body).toEqual({ message: 'Utilisateur introuvable' });
  });

  it('UserController.getDashboard : 200 avec nom, prenom, mail', async () => {
    findUniqueUser.mockResolvedValue({
      email: 'ana@test.fr',
      firstName: 'Ana',
      lastName: 'Test',
    } as never);

    const userService = new UserService();
    const userController = new UserController(userService);
    const mockRequest = { userId: 'uuid-1' } as AuthenticatedRequest;
    const { mockResponse, responseState } = createMockResponse();

    await userController.getDashboard(mockRequest, mockResponse as never);

    expect(responseState.statusCode).toBe(200);
    expect(responseState.body).toEqual({
      nom: 'Test',
      prenom: 'Ana',
      mail: 'ana@test.fr',
    });
  });

  it('Route GET /api/dashboard : répond 401 sans middleware d’authentification', async () => {
    const response = await request(app).get('/api/dashboard');
    expect(response.status).toBe(401);
  });
});