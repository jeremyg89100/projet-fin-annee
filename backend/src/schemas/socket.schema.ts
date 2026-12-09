import { z } from "zod";

export const sendMessageSchema = z.object({
  text: z
    .string()
    .trim()
    .min(1, "Message vide")
    .max(1000, "Message trop long (1000 max)"),
});

export interface ChatPayload {
  id: string;
  userId: string;
  author: string;
  role: string;
  text: string;
  sentAt: string;
}

export interface SocketUser {
  userId: string;
  role: string;
  author: string;
}

export type SocketAck = (
  response: { ok: true } | { ok: false; error: string },
) => void;
