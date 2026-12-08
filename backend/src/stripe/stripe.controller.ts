import type { NextFunction, Request, Response } from "express";
import { z } from "zod";
import type { AuthenticatedRequest } from "../middlewares/auth.middleware.js";
import {
  createCheckoutSessionForOrder,
  handleStripeWebhook,
  StripeServiceError,
  verifyCheckoutSession,
} from "./stripe.service.js";

const createCheckoutSessionSchema = z.object({
  orderId: z.string().uuid("orderId doit être un UUID valide"),
});

const sessionIdParamSchema = z.object({
  sessionId: z.string().trim().min(1, "sessionId manquant"),
});

export async function createCheckoutSessionController(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const userId = req.user?.userId;
    const userRole = req.user?.role ?? "USER";

    if (!userId) {
      return res.status(401).json({ error: "Authentification requise." });
    }

    const parsed = createCheckoutSessionSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        error: "Données invalides",
        details: z.treeifyError(parsed.error),
      });
    }

    const session = await createCheckoutSessionForOrder({
      orderId: parsed.data.orderId,
      requesterUserId: userId,
      requesterRole: userRole,
      requestOrigin: req.headers.origin,
    });
    return res.status(200).json(session);
  } catch (error) {
    if (error instanceof StripeServiceError) {
      return res.status(error.statusCode).json({ error: error.message });
    }
    return next(error);
  }
}

export async function verifyCheckoutSessionController(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
) {
  try {
    if (!req.user) {
      return res.status(401).json({ error: "Authentification requise." });
    }

    const parsed = sessionIdParamSchema.safeParse(req.params);
    if (!parsed.success) {
      return res
        .status(400)
        .json({ error: "Identifiant de session invalide." });
    }

    const result = await verifyCheckoutSession({
      sessionId: parsed.data.sessionId,
      requesterUserId: req.user.userId,
      requesterRole: req.user.role,
    });

    return res.status(200).json(result);
  } catch (error) {
    if (error instanceof StripeServiceError) {
      return res.status(error.statusCode).json({ error: error.message });
    }
    return next(error);
  }
}

export async function stripeWebhookController(req: Request, res: Response) {
  const signature = req.headers["stripe-signature"];

  if (typeof signature !== "string" || !Buffer.isBuffer(req.body)) {
    return res.status(400).json({
      error: "Header stripe-signature ou body brut manquant",
    });
  }

  try {
    const result = await handleStripeWebhook(req.body, signature);
    return res.status(200).json(result);
  } catch (error) {
    if (error instanceof StripeServiceError) {
      return res.status(error.statusCode).json({ error: error.message });
    }
    return res
      .status(500)
      .json({ error: "Erreur lors du traitement du webhook de Stripe" });
  }
}
