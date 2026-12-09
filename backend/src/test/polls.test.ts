import jwt from "jsonwebtoken";
import request from "supertest";
import { beforeEach, describe, expect, it, vi } from "vitest";

const h = vi.hoisted(() => ({
  tx: {
    user: { findUnique: vi.fn() },
    poll: { findUnique: vi.fn(), findUniqueOrThrow: vi.fn() },
    pollVote: { upsert: vi.fn() },
  },
}));

vi.mock("../lib/prisma.js", () => ({
  prisma: {
    poll: {
      create: vi.fn(),
      findMany: vi.fn(),
      findUnique: vi.fn(),
      update: vi.fn(),
      updateMany: vi.fn(),
    },
    $transaction: (callback: (tx: typeof h.tx) => unknown) => callback(h.tx),
  },
}));

vi.mock("../security/blacklist.service.js", () => ({
  isTokenRevoked: vi.fn().mockResolvedValue(false),
}));

vi.mock("../socket/index.js", async (importOriginal) => {
  const actual = await importOriginal<typeof import("../socket/index.js")>();
  return {
    ...actual,
    emitPollEvent: vi.fn(),
  };
});

import { app } from "../app.js";
import { env } from "../config/env.js";
import { prisma } from "../lib/prisma.js";
import { emitPollEvent } from "../socket/index.js";

const POLL_ID = "11111111-1111-4111-8111-111111111111";
const OPT_1 = "22222222-2222-4222-8222-222222222222";
const OPT_2 = "33333333-3333-4333-8333-333333333333";

function tokenFor(role: "USER" | "EDITOR" | "ADMIN", userId = "user-1") {
  return jwt.sign({ userId, role }, env.JWT_SECRET, { expiresIn: "1h" });
}

function makeDbPoll(overrides: Record<string, unknown> = {}) {
  return {
    id: POLL_ID,
    title: "Rationnement de l'eau",
    description: "Vote sur le quota hebdomadaire",
    status: "OPEN",
    closesAt: null,
    createdAt: new Date("2026-12-01T10:00:00.000Z"),
    createdById: "admin-1",
    createdBy: { id: "admin-1", firstName: "Chef", lastName: "Bunker" },
    options: [
      { id: OPT_1, label: "Pour", _count: { votes: 3 } },
      { id: OPT_2, label: "Contre", _count: { votes: 1 } },
    ],
    votes: [],
    ...overrides,
  };
}

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(prisma.poll.updateMany).mockResolvedValue({ count: 0 });
});

describe("POST /api/v1/polls (création)", () => {
  const validBody = {
    title: "Rationnement de l'eau",
    description: "Vote sur le quota hebdomadaire",
    options: ["Pour", "Contre"],
  };

  it("403 : refusé si l'utilisateur n'est pas ADMIN", async () => {
    const res = await request(app)
      .post("/api/v1/polls")
      .set("Authorization", `Bearer ${tokenFor("USER")}`)
      .send(validBody);

    expect(res.status).toBe(403);
    expect(prisma.poll.create).not.toHaveBeenCalled();
  });

  it("400 : refusé si moins de 2 options", async () => {
    const res = await request(app)
      .post("/api/v1/polls")
      .set("Authorization", `Bearer ${tokenFor("ADMIN", "admin-1")}`)
      .send({ title: "Vote invalide", options: ["Seule option"] });

    expect(res.status).toBe(400);
    expect(prisma.poll.create).not.toHaveBeenCalled();
  });

  it("201 : crée le sondage et notifie le front via WebSocket", async () => {
    vi.mocked(prisma.poll.create).mockResolvedValue(makeDbPoll() as never);

    const res = await request(app)
      .post("/api/v1/polls")
      .set("Authorization", `Bearer ${tokenFor("ADMIN", "admin-1")}`)
      .send(validBody);

    expect(res.status).toBe(201);
    expect(res.body.poll.title).toBe(validBody.title);
    expect(res.body.poll.options).toHaveLength(2);
    expect(emitPollEvent).toHaveBeenCalledWith(
      "poll:created",
      expect.objectContaining({ id: POLL_ID, title: validBody.title }),
    );
  });
});

describe("GET /api/v1/polls & GET /api/polls/:id (consultation)", () => {
  it("200 : retourne les décomptes ainsi que hasVoted et myOptionId", async () => {
    vi.mocked(prisma.poll.findMany).mockResolvedValue([
      makeDbPoll({ votes: [{ optionId: OPT_2 }] }),
    ] as never);

    const res = await request(app)
      .get("/api/v1/polls")
      .set("Authorization", `Bearer ${tokenFor("EDITOR", "editor-1")}`);

    expect(res.status).toBe(200);
    expect(res.body.polls[0]).toMatchObject({
      id: POLL_ID,
      totalVotes: 4,
      hasVoted: true,
      myOptionId: OPT_2,
    });
  });

  it("200 : détail d'un vote via /api/polls/:id", async () => {
    vi.mocked(prisma.poll.findUnique).mockResolvedValue(makeDbPoll() as never);

    const res = await request(app)
      .get(`/api/polls/${POLL_ID}`)
      .set("Authorization", `Bearer ${tokenFor("USER")}`);

    expect(res.status).toBe(200);
    expect(res.body.poll.hasVoted).toBe(false);
    expect(res.body.poll.myOptionId).toBeNull();
  });
});

describe("POST /api/v1/polls/:id/vote (soumission / modification)", () => {
  it.each(["USER", "EDITOR", "ADMIN"] as const)(
    "200 : autorise le rôle %s à voter ou changer son choix via upsert",
    async (role) => {
      h.tx.user.findUnique.mockResolvedValue({
        role,
        isBanned: false,
        deletedAt: null,
      });
      h.tx.poll.findUnique.mockResolvedValue({
        id: POLL_ID,
        status: "OPEN",
        closesAt: null,
        options: [{ id: OPT_1 }, { id: OPT_2 }],
      });
      h.tx.poll.findUniqueOrThrow.mockResolvedValue(
        makeDbPoll({ votes: [{ optionId: OPT_1 }] }),
      );

      const res = await request(app)
        .post(`/api/v1/polls/${POLL_ID}/vote`)
        .set("Authorization", `Bearer ${tokenFor(role, "voter-1")}`)
        .send({ optionId: OPT_1 });

      expect(res.status).toBe(200);
      expect(h.tx.pollVote.upsert).toHaveBeenCalledWith({
        where: { pollId_userId: { pollId: POLL_ID, userId: "voter-1" } },
        create: { pollId: POLL_ID, optionId: OPT_1, userId: "voter-1" },
        update: { optionId: OPT_1 },
      });
      expect(res.body.poll.hasVoted).toBe(true);
      expect(res.body.poll.myOptionId).toBe(OPT_1);
    },
  );

  it("409 : interdit de voter sur un sondage CLOSED", async () => {
    h.tx.user.findUnique.mockResolvedValue({
      role: "USER",
      isBanned: false,
      deletedAt: null,
    });
    h.tx.poll.findUnique.mockResolvedValue({
      id: POLL_ID,
      status: "CLOSED",
      closesAt: null,
      options: [{ id: OPT_1 }, { id: OPT_2 }],
    });

    const res = await request(app)
      .post(`/api/v1/polls/${POLL_ID}/vote`)
      .set("Authorization", `Bearer ${tokenFor("USER")}`)
      .send({ optionId: OPT_1 });

    expect(res.status).toBe(409);
    expect(h.tx.pollVote.upsert).not.toHaveBeenCalled();
  });
});

describe("PATCH /api/polls/:id/close & /duration (administration)", () => {
  it("200 : clôture manuelle par un ADMIN", async () => {
    vi.mocked(prisma.poll.findUnique).mockResolvedValue({
      id: POLL_ID,
    } as never);
    vi.mocked(prisma.poll.update).mockResolvedValue(
      makeDbPoll({ status: "CLOSED" }) as never,
    );

    const res = await request(app)
      .patch(`/api/polls/${POLL_ID}/close`)
      .set("Authorization", `Bearer ${tokenFor("ADMIN")}`);

    expect(res.status).toBe(200);
    expect(res.body.poll.status).toBe("CLOSED");
    expect(emitPollEvent).toHaveBeenCalledWith(
      "poll:closed",
      expect.objectContaining({ id: POLL_ID, status: "CLOSED" }),
    );
  });

  it("200 : prolongation manuelle du temps restant par un ADMIN", async () => {
    vi.mocked(prisma.poll.findUnique).mockResolvedValue({
      id: POLL_ID,
      status: "OPEN",
      closesAt: new Date(Date.now() + 10 * 60_000),
    } as never);
    vi.mocked(prisma.poll.update).mockResolvedValue(
      makeDbPoll({ closesAt: new Date(Date.now() + 40 * 60_000) }) as never,
    );

    const res = await request(app)
      .patch(`/api/v1/polls/${POLL_ID}/duration`)
      .set("Authorization", `Bearer ${tokenFor("ADMIN")}`)
      .send({ addMinutes: 30 });

    expect(res.status).toBe(200);
    expect(prisma.poll.update).toHaveBeenCalled();
  });
});
