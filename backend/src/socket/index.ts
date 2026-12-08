import type { Server as HttpServer } from "node:http";
import jwt from "jsonwebtoken";
import { Server } from "socket.io";
import { z } from "zod";
import { prisma } from "../lib/prisma.js";
import { getJwtSecret } from "../lib/jwtSecret.js";

/** Seuls ces rôles ont accès au chat. */
const ALLOWED_ROLES = ["EDITOR", "ADMIN"];
const HISTORY_SIZE = 50;

export interface ChatPayload {
  id: string;
  userId: string;
  author: string; // "Prénom Nom"
  role: string;
  text: string;
  sentAt: string; // date ISO
}

interface SocketUser {
  userId: string;
  role: string;
  author: string;
}

const sendSchema = z.object({
  text: z
    .string()
    .trim()
    .min(1, "Message vide")
    .max(1000, "Message trop long (1000 max)"),
});

type Ack = (response: { ok: true } | { ok: false; error: string }) => void;

/**
 * Attache Socket.IO au serveur HTTP.
 *
 * Connexion : `io({ auth: { token } })` avec le JWT. Refusée (connect_error) si :
 *   - UNAUTHORIZED : token absent/invalide/expiré, compte introuvable ou banni
 *   - FORBIDDEN    : le rôle n'est pas EDITOR ou ADMIN
 * Le rôle est relu EN BASE (pas dans le JWT) : un rôle retiré est pris en compte à la
 * connexion suivante, sans attendre l'expiration du token (24 h).
 *
 * Client -> serveur : `chat:send` { text } (avec accusé de réception) et `chat:typing`
 * Serveur -> client : `chat:history` (à la connexion, 50 derniers messages, du plus ancien
 *                     au plus récent), `chat:message` (à tous, expéditeur compris),
 *                     `chat:typing` (aux autres)
 * L'identité de l'auteur vient TOUJOURS du serveur, jamais du contenu envoyé par le client.
 */
export function createSocketServer(httpServer: HttpServer): Server {
  const io = new Server(httpServer, {
    cors: { origin: process.env.FRONTEND_URL ?? "http://127.0.0.1:5173" },
  });

  io.use(async (socket, next) => {
    const token: unknown = socket.handshake.auth?.token;
    if (typeof token !== "string") {
      return next(new Error("UNAUTHORIZED"));
    }

    try {
      // Même secret (et même valeur de secours) que auth.middleware.ts
      const secret = getJwtSecret();
      const decoded = jwt.verify(token, secret) as { userId: string };

      const dbUser = await prisma.user.findUnique({
        where: { id: decoded.userId },
        select: { firstName: true, lastName: true, role: true, isBanned: true },
      });
      if (!dbUser || dbUser.isBanned) {
        return next(new Error("UNAUTHORIZED"));
      }
      if (!ALLOWED_ROLES.includes(dbUser.role)) {
        return next(new Error("FORBIDDEN"));
      }

      const user: SocketUser = {
        userId: decoded.userId,
        role: dbUser.role,
        author: `${dbUser.firstName} ${dbUser.lastName}`,
      };
      socket.data.user = user;
      next();
    } catch {
      next(new Error("UNAUTHORIZED"));
    }
  });

  io.on("connection", async (socket) => {
    const { userId, role, author } = socket.data.user as SocketUser;
    console.log(`[socket] connexion ${userId} (${role})`);

    socket.on("disconnect", (reason) => {
      console.log(`[socket] déconnexion ${userId} (${reason})`);
    });

    // Historique envoyé uniquement au client qui vient de se connecter
    try {
      const rows = await prisma.chatMessage.findMany({
        orderBy: { createdAt: "desc" },
        take: HISTORY_SIZE,
        include: {
          user: { select: { firstName: true, lastName: true, role: true } },
        },
      });
      const history: ChatPayload[] = rows.reverse().map((row) => ({
        id: row.id,
        userId: row.userId,
        author: `${row.user.firstName} ${row.user.lastName}`,
        role: row.user.role,
        text: row.content,
        sentAt: row.createdAt.toISOString(),
      }));
      socket.emit("chat:history", history);
    } catch (error) {
      console.error("[socket] impossible de charger l’historique :", error);
      socket.emit("chat:history", []);
    }

    socket.on("chat:send", async (payload: unknown, ack?: Ack) => {
      const parsed = sendSchema.safeParse(payload);
      if (!parsed.success) {
        ack?.({
          ok: false,
          error: parsed.error.issues[0]?.message ?? "Message invalide",
        });
        return;
      }

      try {
        // On enregistre d'abord : un message diffusé est toujours un message sauvegardé
        const saved = await prisma.chatMessage.create({
          data: { userId, content: parsed.data.text },
          select: { id: true, content: true, createdAt: true },
        });
        const message: ChatPayload = {
          id: saved.id,
          userId,
          author,
          role,
          text: saved.content,
          sentAt: saved.createdAt.toISOString(),
        };
        io.emit("chat:message", message);
        ack?.({ ok: true });
      } catch (error) {
        console.error("[socket] échec d’enregistrement du message :", error);
        ack?.({ ok: false, error: "Erreur serveur, message non envoyé" });
      }
    });

    socket.on("chat:typing", () => {
      socket.broadcast.emit("chat:typing", { userId, author });
    });
  });

  return io;
}
