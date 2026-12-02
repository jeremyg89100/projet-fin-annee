import request from 'supertest';
import { beforeEach, describe, expect, it, vi } from 'vitest';

// --- Aucun accès réseau : base, Redis/BullMQ mockés ; client généré remplacé par un faux
// (voir alias dans vitest.config.ts) => pas besoin de `prisma generate` ni de Redis ---
vi.mock('../lib/prisma.js', () => ({
  prisma: {
    user: {
      findUnique: vi.fn(),
      create: vi.fn(),
    },
  },
}));

vi.mock('../queues/checkEmail.queue.js', () => ({
  verificationEmailQueue: { add: vi.fn() },
}));

import app from '../server.js';
import { prisma } from '../lib/prisma.js';
import { verificationEmailQueue } from '../queues/checkEmail.queue.js';
import { AuthService } from '../services/auth.service.js';
import { AuthController } from '../controllers/auth.controller.js';
import { UserService } from '../services/user.service.js';
import { UserController, type AuthenticatedRequest } from '../controllers/user.controller.js';

const findUnique = vi.mocked(prisma.user.findUnique);
const queueAdd = vi.mocked(verificationEmailQueue.add);

const registerPayload = {
  email: 'Ana@Test.fr',
  firstName: 'Ana',
  lastName: 'Test',
  password: 'motdepasse123',
};

function createMockResponse() {
  const responseState: { statusCode: number; body: unknown } = {
    statusCode: 200,
    body: undefined,
  };

  const mockRes = {
    status(code: number) {
      responseState.statusCode = code;
      return this;
    },
    json(payload: unknown) {
      responseState.body = payload;
      return this;
    },
  };

  return { mockRes, responseState };
}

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
  it('201 : crée le compte et masque passwordHash', async () => {
    queueAdd.mockResolvedValue({} as never);

    const res = await request(app).post('/api/auth/register').send(registerPayload);

    expect(res.status).toBe(201);
    expect(res.body.message).toBe('Compte créé. Vérifiez votre boîte e-mail.');
    expect(res.body.user).not.toHaveProperty('passwordHash');
    expect(res.body.user).toMatchObject({
      email: 'Ana@Test.fr',
      firstName: 'Ana',
      lastName: 'Test',
      isVerified: false,
    });
  });

  it('201 : met l’e-mail de vérification dans la file', async () => {
    queueAdd.mockResolvedValue({} as never);

    await request(app).post('/api/auth/register').send(registerPayload);

    expect(queueAdd).toHaveBeenCalledTimes(1);
    const [jobName, jobData] = queueAdd.mock.calls[0]!;
    expect(jobName).toBe('send-verification-email');
    expect(jobData).toMatchObject({
      recipientEmail: 'Ana@Test.fr',
      nom: 'Test',
      prenom: 'Ana',
    });
    expect(typeof jobData.tokenOrCode).toBe('string');
    expect(jobData.tokenOrCode).toContain('/api/auth/verify-email');
  });

  it('500 si la file (Redis) est en panne', async () => {
    queueAdd.mockRejectedValue(new Error('Redis injoignable'));
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {});

    const res = await request(app).post('/api/auth/register').send(registerPayload);

    expect(res.status).toBe(500);
    spy.mockRestore();
  });

  it('AuthService.registerUser : retourne l’utilisateur et déclenche l’envoi d’e-mail', async () => {
    queueAdd.mockResolvedValue({} as never);

    const authService = new AuthService();
    const user = await authService.registerUser(registerPayload);

    expect(user).toEqual({
      id: 'user-id-placeholder',
      email: 'Ana@Test.fr',
      firstName: 'Ana',
      lastName: 'Test',
      isVerified: false,
    });
    expect(queueAdd).toHaveBeenCalledTimes(1);
  });

  it('AuthController.register : répond 201 avec le message et l’utilisateur', async () => {
    queueAdd.mockResolvedValue({} as never);

    const authService = new AuthService();
    const authController = new AuthController(authService);
    const mockReq = { body: registerPayload } as never;
    const { mockRes, responseState } = createMockResponse();

    await authController.register(mockReq, mockRes as never);

    expect(responseState.statusCode).toBe(201);
    expect(responseState.body).toEqual({
      message: 'Compte créé. Vérifiez votre boîte e-mail.',
      user: {
        id: 'user-id-placeholder',
        email: 'Ana@Test.fr',
        firstName: 'Ana',
        lastName: 'Test',
        isVerified: false,
      },
    });
  });
});

describe('UserService & UserController (GET /dashboard)', () => {
  it('UserService.findUserProfileById : retourne le profil attendu depuis Prisma', async () => {
    findUnique.mockResolvedValue({
      email: 'ana@test.fr',
      firstName: 'Ana',
      lastName: 'Test',
    } as never);

    const userService = new UserService();
    const profile = await userService.findUserProfileById('uuid-1');

    expect(findUnique).toHaveBeenCalledTimes(1);
    expect(profile).toEqual({
      email: 'ana@test.fr',
      firstName: 'Ana',
      lastName: 'Test',
    });
  });

  it('UserController.getDashboard : 401 si userId est absent', async () => {
    const userService = new UserService();
    const userController = new UserController(userService);
    const mockReq = {} as AuthenticatedRequest;
    const { mockRes, responseState } = createMockResponse();

    await userController.getDashboard(mockReq, mockRes as never);

    expect(responseState.statusCode).toBe(401);
    expect(responseState.body).toEqual({ message: 'Utilisateur non authentifié' });
    expect(findUnique).not.toHaveBeenCalled();
  });

  it('UserController.getDashboard : 404 si l’utilisateur est introuvable', async () => {
    findUnique.mockResolvedValue(null);

    const userService = new UserService();
    const userController = new UserController(userService);
    const mockReq = { userId: 'uuid-inexistant' } as AuthenticatedRequest;
    const { mockRes, responseState } = createMockResponse();

    await userController.getDashboard(mockReq, mockRes as never);

    expect(responseState.statusCode).toBe(404);
    expect(responseState.body).toEqual({ message: 'Utilisateur introuvable' });
  });

  it('UserController.getDashboard : 200 avec nom, prenom, mail', async () => {
    findUnique.mockResolvedValue({
      email: 'ana@test.fr',
      firstName: 'Ana',
      lastName: 'Test',
    } as never);

    const userService = new UserService();
    const userController = new UserController(userService);
    const mockReq = { userId: 'uuid-1' } as AuthenticatedRequest;
    const { mockRes, responseState } = createMockResponse();

    await userController.getDashboard(mockReq, mockRes as never);

    expect(responseState.statusCode).toBe(200);
    expect(responseState.body).toEqual({
      nom: 'Test',
      prenom: 'Ana',
      mail: 'ana@test.fr',
    });
  });

  it('Route GET /api/dashboard : répond 401 sans middleware d’authentification', async () => {
    const res = await request(app).get('/api/dashboard');
    expect(res.status).toBe(401);
  });
});