import { z } from "zod";

export const createCheckoutSessionSchema = z.object({
  orderId: z.uuid("orderId doit être un UUID valide"),
});

export const sessionIdParamSchema = z.object({
  sessionId: z.string().trim().min(1, "sessionId manquant"),
});

export interface CreateCheckoutSessionParams {
  orderId: string;
  requesterUserId: string;
  requesterRole?: string;
  requestOrigin?: string;
}

export interface VerifyCheckoutSessionParams {
  sessionId: string;
  requesterUserId: string;
  requesterRole: string;
}
