import type { Server as HttpServer } from "node:http";
import jwt from "jsonwebtoken";
import { Server } from "socket.io";
import { env } from "../config/env.js";
import { prisma } from "../lib/prisma.js";
import {
  sendMessageSchema,
  type ChatPayload,
  type SocketAck,
  type SocketUser,
} from "../schemas/socket.schema.js";

const ALLOWED_ROLES = ["EDITOR", "ADMIN"];
const HISTORY_SIZE = 50;

let ioInstance: Server | null = null;

export function emitPollEvent(
  event: "poll:created" | "poll:updated" | "poll:closed",
  payload: unknown,
) {
  ioInstance?.emit(event, payload);
}

export function createSocketServer(httpServer: HttpServer): Server {
  const io = new Server(httpServer, {
    cors: { origin: env.FRONTEND_URL },
  });

  ioInstance = io;

  io.use(async (socket, next) => {
    const token: unknown = socket.handshake.auth?.token;
    if (typeof token !== "string") {
      return next(new Error("UNAUTHORIZED"));
    }

    try {
      const decoded = jwt.verify(token, env.JWT_SECRET) as { userId: string };

      const dbUser = await prisma.user.findUnique({
        where: { id: decoded.userId },
        select: {
          firstName: true,
          lastName: true,
          role: true,
          isBanned: true,
          deletedAt: true,
        },
      });

      if (!dbUser || dbUser.isBanned || dbUser.deletedAt) {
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

    // On écoute les événements AVANT d'attendre la base pour ne rater aucun message
    socket.on("chat:send", async (payload: unknown, ack?: SocketAck) => {
      const parsed = sendMessageSchema.safeParse(payload);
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

    // On envoit l'historique seulement a ceux qui viennent de se connecter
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
  });

  return io;
}
