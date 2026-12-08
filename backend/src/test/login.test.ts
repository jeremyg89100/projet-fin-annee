import argon2 from "argon2";
import jwt from "jsonwebtoken";
import request from "supertest";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("../lib/prisma.js", () => ({
  prisma: {
    user: { findUnique: vi.fn() },
    twoFactorChallenge: { create: vi.fn() },
  },
}));
vi.mock("../queues/checkEmail.queue.js", () => ({
  verificationEmailQueue: { add: vi.fn() },
}));

import { app } from "../app.js";
import { AuthService } from "../auth/auth.service.js";
import { prisma } from "../lib/prisma.js";

const PASSWORD = "motdepasse123";
const SECRET = "secret-de-test";
let passwordHash: string;

const findUnique = vi.mocked(prisma.user.findUnique);
const dbUser = (overrides = {}) =>
  ({
    id: "u1",
    email: "ana@test.fr",
    firstName: "Ana",
    lastName: "Test",
    role: "EDITOR",
    passwordHash,
    isEmailVerified: true,
    is2FA: false,
    ...overrides,
  }) as any;

beforeAll(async () => {
  vi.stubEnv("JWT_SECRET", SECRET);
  passwordHash = await argon2.hash(PASSWORD);
});
afterAll(() => vi.unstubAllEnvs());
beforeEach(() => vi.resetAllMocks());

describe("AuthService.login", () => {
  it("e-mail inconnu et mauvais mot de passe donnent la même erreur", async () => {
    findUnique.mockResolvedValueOnce(null);
    const unknownEmail = await AuthService.login({
      email: "inconnu@test.fr",
      password: PASSWORD,
    }).catch((error: Error) => error.message);

    findUnique.mockResolvedValueOnce(dbUser());
    const wrongPassword = await AuthService.login({
      email: "ana@test.fr",
      password: "mauvais-mot-de-passe",
    }).catch((error: Error) => error.message);

    expect(unknownEmail).toBe("INVALID_CREDENTIALS");
    expect(wrongPassword).toBe("INVALID_CREDENTIALS");
  });

  it("refuse un compte dont l'e-mail n'est pas vérifié", async () => {
    findUnique.mockResolvedValue(dbUser({ isEmailVerified: false }));

    await expect(
      AuthService.login({ email: "ana@test.fr", password: PASSWORD }),
    ).rejects.toThrow("EMAIL_NOT_VERIFIED");
  });

  it("avec la double authentification : un code est envoyé et aucun jeton n'est donné", async () => {
    findUnique.mockResolvedValue(dbUser({ is2FA: true }));

    const result = await AuthService.login({ email: "ana@test.fr", password: PASSWORD });

    expect(result).toEqual({ requires2FA: true, userId: "u1" });
    expect(prisma.twoFactorChallenge.create).toHaveBeenCalledTimes(1);
  });

  it("connexion réussie : jeton valable 24 h avec l'identifiant et le rôle, sans mot de passe", async () => {
    findUnique.mockResolvedValue(dbUser());

    const result = await AuthService.login({ email: " Ana@Test.fr ", password: PASSWORD });

    expect(result.requires2FA).toBe(false);
    if (result.requires2FA) return;
    const payload = jwt.verify(result.token, SECRET) as jwt.JwtPayload;
    expect(payload).toMatchObject({ userId: "u1", role: "EDITOR" });
    expect(payload.exp! - payload.iat!).toBe(24 * 60 * 60);
    expect(JSON.stringify(result)).not.toContain("passwordHash");
    expect(JSON.stringify(result)).not.toContain(passwordHash);
  });
});

describe("POST /api/v1/auth/login", () => {
  it("identifiants incorrects : 401", async () => {
    findUnique.mockResolvedValue(null);

    const res = await request(app)
      .post("/api/v1/auth/login")
      .send({ email: "inconnu@test.fr", password: PASSWORD });

    expect(res.status).toBe(401);
    expect(res.body.token).toBeUndefined();
  });

  it("e-mail non vérifié : 403 et pas de jeton", async () => {
    findUnique.mockResolvedValue(dbUser({ isEmailVerified: false }));

    const res = await request(app)
      .post("/api/v1/auth/login")
      .send({ email: "ana@test.fr", password: PASSWORD });

    expect(res.status).toBe(403);
    expect(res.body.token).toBeUndefined();
  });
});
