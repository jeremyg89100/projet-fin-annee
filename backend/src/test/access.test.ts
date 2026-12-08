import jwt from "jsonwebtoken";
import request from "supertest";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";

vi.mock("../lib/prisma.js", () => ({ prisma: { user: { findUnique: vi.fn() } } }));
vi.mock("../queues/checkEmail.queue.js", () => ({
  verificationEmailQueue: { add: vi.fn() },
}));

import { app } from "../app.js";
import { requireAdmin } from "../middlewares/admin.middleware.js";
import { requireEditor } from "../middlewares/requireEditor.js";

const SECRET = "secret-de-test";
const ORDER_ID = "6f0a1b2c-3d4e-4f5a-8b6c-7d8e9f0a1b2c";
const tokenFor = (role: string, key = SECRET, expiresIn: number = 3600) =>
  jwt.sign({ userId: "u1", role }, key, { expiresIn });

beforeAll(() => vi.stubEnv("JWT_SECRET", SECRET));
afterAll(() => vi.unstubAllEnvs());

describe("routes protégées", () => {
  it("l'administration exige une connexion", async () => {
    const res = await request(app).get("/api/v1/admin/users");
    expect(res.status).toBe(401);
  });

  it("l'administration est interdite à un simple utilisateur", async () => {
    const res = await request(app)
      .get("/api/v1/admin/users")
      .set("Authorization", `Bearer ${tokenFor("USER")}`);
    expect(res.status).toBe(403);
  });

  it("le remboursement d'une commande est interdit à un simple utilisateur", async () => {
    const res = await request(app)
      .post(`/api/v1/orders/${ORDER_ID}/refund`)
      .set("Authorization", `Bearer ${tokenFor("USER")}`);
    expect(res.status).toBe(403);
  });

  it.each([
    ["signé avec un autre secret", tokenFor("ADMIN", "autre-secret")],
    ["expiré", tokenFor("ADMIN", SECRET, -10)],
    ["n'importe quoi", "pas-un-jwt"],
  ])("refuse un jeton %s", async (_label, token) => {
    const res = await request(app)
      .get("/api/v1/orders")
      .set("Authorization", `Bearer ${token}`);
    expect(res.status).toBe(401);
  });
});

function run(middleware: typeof requireAdmin, role?: string) {
  const req: any = { user: role ? { userId: "u1", role } : undefined };
  const res: any = { status: vi.fn().mockReturnThis(), json: vi.fn() };
  const next = vi.fn();
  middleware(req, res, next);
  return { res, next };
}

describe("requireAdmin / requireEditor", () => {
  it("requireAdmin laisse passer un ADMIN et refuse EDITOR, USER ou personne", () => {
    expect(run(requireAdmin, "ADMIN").next).toHaveBeenCalled();
    for (const role of ["EDITOR", "USER", undefined]) {
      const { res, next } = run(requireAdmin, role);
      expect(next).not.toHaveBeenCalled();
      expect(res.status).toHaveBeenCalledWith(403);
    }
  });

  it("requireEditor laisse passer EDITOR et ADMIN, refuse USER", () => {
    expect(run(requireEditor, "EDITOR").next).toHaveBeenCalled();
    expect(run(requireEditor, "ADMIN").next).toHaveBeenCalled();
    const { res, next } = run(requireEditor, "USER");
    expect(next).not.toHaveBeenCalled();
    expect(res.status).toHaveBeenCalledWith(403);
  });
});
