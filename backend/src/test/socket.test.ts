import { createServer, type Server as HttpServer } from "node:http";
import type { AddressInfo } from "node:net";
import jwt from "jsonwebtoken";
import { io as connect, type Socket } from "socket.io-client";
import type { Server } from "socket.io";
import {
  afterAll,
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";

// Base de données mockée : pas de Postgres nécessaire
vi.mock("../lib/prisma.js", () => ({
  prisma: {
    user: { findUnique: vi.fn() },
    chatMessage: { findMany: vi.fn(), create: vi.fn() },
  },
}));

import { env } from "../config/env.js";
import { prisma } from "../lib/prisma.js";
import { createSocketServer } from "../socket/index.js";

const SECRET = env.JWT_SECRET;
const tokenFor = (userId: string, secret = SECRET) =>
  jwt.sign({ userId, role: "IGNORÉ" }, secret);

// "Table" des utilisateurs : le rôle fait foi ICI (en base), pas dans le JWT
const users: Record<
  string,
  {
    firstName: string;
    lastName: string;
    role: string;
    isBanned: boolean;
    deletedAt: Date | null;
  }
> = {
  ana: {
    firstName: "Ana",
    lastName: "Admin",
    role: "ADMIN",
    isBanned: false,
    deletedAt: null,
  },
  eli: {
    firstName: "Eli",
    lastName: "Editor",
    role: "EDITOR",
    isBanned: false,
    deletedAt: null,
  },
  uma: {
    firstName: "Uma",
    lastName: "User",
    role: "USER",
    isBanned: false,
    deletedAt: null,
  },
  ben: {
    firstName: "Ben",
    lastName: "Banni",
    role: "ADMIN",
    isBanned: true,
    deletedAt: null,
  },
  del: {
    firstName: "Del",
    lastName: "Supprime",
    role: "ADMIN",
    isBanned: false,
    deletedAt: new Date("2026-01-01T00:00:00Z"),
  },
};

let httpServer: HttpServer;
let ioServer: Server;
let url: string;
const clients: Socket[] = [];

const findUser = vi.mocked(prisma.user.findUnique);
const findMessages = vi.mocked(prisma.chatMessage.findMany);
const createMessage = vi.mocked(prisma.chatMessage.create);

beforeAll(async () => {
  httpServer = createServer();
  ioServer = createSocketServer(httpServer);
  await new Promise<void>((resolve) => httpServer.listen(0, resolve));
  url = `http://127.0.0.1:${(httpServer.address() as AddressInfo).port}`;
});

beforeEach(() => {
  findUser.mockImplementation(
    (async ({ where }: { where: { id: string } }) =>
      users[where.id] ?? null) as never,
  );
  findMessages.mockResolvedValue([] as never);
  createMessage.mockImplementation((async ({
    data,
  }: {
    data: { userId: string; content: string };
  }) => ({
    id: "msg-1",
    content: data.content,
    createdAt: new Date("2026-01-01T10:00:00Z"),
  })) as never);
});

afterEach(() => {
  clients.splice(0).forEach((c) => c.disconnect());
  vi.clearAllMocks();
});

afterAll(async () => {
  await ioServer.close();
});

/** Ouvre une connexion et attend qu'elle soit établie. */
async function login(token?: string): Promise<Socket> {
  const socket = connect(url, {
    auth: token ? { token } : {},
    forceNew: true,
    reconnection: false,
  });
  clients.push(socket);
  await new Promise<void>((resolve, reject) => {
    socket.once("connect", resolve);
    socket.once("connect_error", reject);
  });
  return socket;
}

const waitFor = <T>(socket: Socket, event: string) =>
  new Promise<T>((resolve) => socket.once(event, resolve));

/** Vrai si l'événement N'ARRIVE PAS pendant `ms` millisecondes. */
const neverReceives = (socket: Socket, event: string, ms = 150) =>
  new Promise<boolean>((resolve) => {
    const onEvent = () => resolve(false);
    socket.once(event, onEvent);
    setTimeout(() => {
      socket.off(event, onEvent);
      resolve(true);
    }, ms);
  });

const send = (socket: Socket, payload: unknown) =>
  socket.emitWithAck("chat:send", payload) as Promise<{
    ok: boolean;
    error?: string;
  }>;

describe("authentification de la connexion", () => {
  it("refuse sans token", async () => {
    await expect(login()).rejects.toThrow("UNAUTHORIZED");
  });

  it("refuse un token invalide", async () => {
    await expect(login("pas-un-jwt")).rejects.toThrow("UNAUTHORIZED");
  });

  it("refuse un token signé avec un autre secret", async () => {
    await expect(login(tokenFor("ana", "autre-secret"))).rejects.toThrow(
      "UNAUTHORIZED",
    );
  });

  it("refuse un compte qui n’existe plus", async () => {
    await expect(login(tokenFor("fantome"))).rejects.toThrow("UNAUTHORIZED");
  });

  it("refuse un compte banni, même administrateur", async () => {
    await expect(login(tokenFor("ben"))).rejects.toThrow("UNAUTHORIZED");
  });
});

it("refuse un compte supprimé, même administrateur", async () => {
  await expect(login(tokenFor("del"))).rejects.toThrow("UNAUTHORIZED");
});

describe("réservé aux éditeurs et administrateurs", () => {
  it("refuse un simple USER (FORBIDDEN)", async () => {
    await expect(login(tokenFor("uma"))).rejects.toThrow("FORBIDDEN");
  });

  it.each([
    ["eli", "EDITOR"],
    ["ana", "ADMIN"],
  ])("accepte %s (%s)", async (id) => {
    const socket = await login(tokenFor(id));
    expect(socket.connected).toBe(true);
  });

  it("le rôle vient de la base, pas du JWT (rôle retiré => refus immédiat)", async () => {
    // Le JWT de "uma" dit "IGNORÉ" ; on lui donne EDITOR en base, puis on le lui retire
    users.uma!.role = "EDITOR";
    const socket = await login(tokenFor("uma"));
    expect(socket.connected).toBe(true);

    users.uma!.role = "USER";
    await expect(login(tokenFor("uma"))).rejects.toThrow("FORBIDDEN");
  });
});

describe("historique", () => {
  it("envoie les 50 derniers messages du plus ancien au plus récent", async () => {
    const row = (id: string, content: string, at: string) => ({
      id,
      userId: "eli",
      content,
      createdAt: new Date(at),
      user: { firstName: "Eli", lastName: "Editor", role: "EDITOR" },
    });
    // la base les renvoie du plus récent au plus ancien
    findMessages.mockResolvedValue([
      row("m2", "deuxième", "2026-01-01T11:00:00Z"),
      row("m1", "premier", "2026-01-01T10:00:00Z"),
    ] as never);
    const socket = connect(url, {
      auth: { token: tokenFor("ana") },
      forceNew: true,
      reconnection: false,
    });
    clients.push(socket);

    const history = await waitFor<Array<Record<string, string>>>(
      socket,
      "chat:history",
    );

    expect(history.map((m) => m.text)).toEqual(["premier", "deuxième"]);
    expect(history[0]).toMatchObject({
      author: "Eli Editor",
      role: "EDITOR",
      userId: "eli",
    });
    expect(findMessages.mock.calls[0]![0]).toMatchObject({
      take: 50,
      orderBy: { createdAt: "desc" },
    });
  });

  it("envoie un historique vide si la base est en panne (la connexion reste ouverte)", async () => {
    findMessages.mockRejectedValue(new Error("base injoignable"));
    const spy = vi.spyOn(console, "error").mockImplementation(() => {});
    const socket = connect(url, {
      auth: { token: tokenFor("ana") },
      forceNew: true,
      reconnection: false,
    });
    clients.push(socket);

    expect(await waitFor(socket, "chat:history")).toEqual([]);
    spy.mockRestore();
  });
});

describe("chat:send", () => {
  it("enregistre en base puis diffuse à tous, expéditeur compris", async () => {
    const ana = await login(tokenFor("ana"));
    const eli = await login(tokenFor("eli"));
    const forAna = waitFor<Record<string, string>>(ana, "chat:message");
    const forEli = waitFor<Record<string, string>>(eli, "chat:message");

    const ack = await send(ana, { text: "Bonjour" });

    expect(ack).toEqual({ ok: true });
    expect(createMessage.mock.calls[0]![0].data).toEqual({
      userId: "ana",
      content: "Bonjour",
    });
    for (const message of [await forAna, await forEli]) {
      expect(message).toEqual({
        id: "msg-1",
        userId: "ana",
        author: "Ana Admin",
        role: "ADMIN",
        text: "Bonjour",
        sentAt: "2026-01-01T10:00:00.000Z",
      });
    }
  });

  it("l’identité vient du serveur : un userId/role/author envoyé par le client est ignoré", async () => {
    const eli = await login(tokenFor("eli"));
    const received = waitFor<Record<string, string>>(eli, "chat:message");

    await send(eli, {
      text: "Coucou",
      userId: "ana",
      role: "ADMIN",
      author: "Ana Admin",
    });

    expect(await received).toMatchObject({
      userId: "eli",
      role: "EDITOR",
      author: "Eli Editor",
    });
    expect(createMessage.mock.calls[0]![0].data.userId).toBe("eli");
  });

  it("retire les espaces autour du texte", async () => {
    const ana = await login(tokenFor("ana"));

    await send(ana, { text: "   salut   " });

    expect(createMessage.mock.calls[0]![0].data.content).toBe("salut");
  });

  it.each([
    ["texte vide", { text: "" }],
    ["texte uniquement des espaces", { text: "    " }],
    ["texte trop long (> 1000)", { text: "a".repeat(1001) }],
    ["texte qui n’est pas une chaîne", { text: 123 }],
    ["payload absent", undefined],
    ["payload qui n’est pas un objet", "bonjour"],
  ])(
    "refuse : %s (ack en erreur, rien d’enregistré ni diffusé)",
    async (_label, payload) => {
      const ana = await login(tokenFor("ana"));
      const eli = await login(tokenFor("eli"));
      const silent = neverReceives(eli, "chat:message");

      const ack = await send(ana, payload);

      expect(ack.ok).toBe(false);
      expect(ack.error).toBeTruthy();
      expect(createMessage).not.toHaveBeenCalled();
      expect(await silent).toBe(true);
    },
  );

  it("accepte exactement 1000 caractères", async () => {
    const ana = await login(tokenFor("ana"));
    expect(await send(ana, { text: "a".repeat(1000) })).toEqual({ ok: true });
  });

  it("base en panne : ack en erreur et RIEN n’est diffusé", async () => {
    createMessage.mockRejectedValue(new Error("base injoignable"));
    const spy = vi.spyOn(console, "error").mockImplementation(() => {});
    const ana = await login(tokenFor("ana"));
    const eli = await login(tokenFor("eli"));
    const silent = neverReceives(eli, "chat:message");

    const ack = await send(ana, { text: "perdu ?" });

    expect(ack).toEqual({
      ok: false,
      error: "Erreur serveur, message non envoyé",
    });
    expect(await silent).toBe(true);
    spy.mockRestore();
  });
});

describe("chat:typing", () => {
  it("prévient les autres clients (avec le nom), pas l’expéditeur", async () => {
    const ana = await login(tokenFor("ana"));
    const eli = await login(tokenFor("eli"));
    const forEli = waitFor<Record<string, string>>(eli, "chat:typing");
    const anaSilent = neverReceives(ana, "chat:typing");

    ana.emit("chat:typing");

    expect(await forEli).toEqual({ userId: "ana", author: "Ana Admin" });
    expect(await anaSilent).toBe(true);
  });
});
