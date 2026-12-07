import type { NextFunction, Request, Response } from "express";
import { z } from "zod";
import type { AuthenticatedRequest } from "../middlewares/auth.middleware.js";
import {
  cancelPendingOrder,
  createCheckoutFromCart,
  createCheckoutSessionForOrder,
  handleStripeWebhook,
  StripeServiceError,
  verifyCheckoutSession,
} from "./stripe.service.js";

const createCheckoutSessionSchema = z.object({
  orderId: z.uuid("orderId doit être un UUID valide"),
});

const createCheckoutFromCartSchema = z.object({
  items: z
    .array(
      z.object({
        productId: z.uuid("productId doit être un UUID valide"),
        quantity: z
          .number()
          .int()
          .min(1, "La quantité doit être d'au moins 1")
          .max(99),
      }),
    )
    .min(1, "Votre panier est vide."),
  promoCode: z.string().trim().max(50).optional(),
});

const sessionIdParamSchema = z.object({
  sessionId: z.string().trim().min(1, "sessionId manquant"),
});

const orderIdParamSchema = z.object({
  orderId: z.uuid("orderId doit être un UUID valide"),
});

export async function createCheckoutFromCartController(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
) {
  try {
    if (!req.user) {
      return res.status(401).json({ error: "Authentification requise." });
    }

    const parsed = createCheckoutFromCartSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        error:
          parsed.error.issues[0]?.message ?? "Données du panier invalides.",
        details: z.treeifyError(parsed.error),
      });
    }

    const result = await createCheckoutFromCart({
      userId: req.user.userId,
      items: parsed.data.items,
      promoCode: parsed.data.promoCode,
      requestOrigin: req.headers.origin,
    });

    return res.status(201).json(result);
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

export async function cancelPendingOrderController(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
) {
  try {
    if (!req.user) {
      return res.status(401).json({ error: "Authentification requise." });
    }

    const parsed = orderIdParamSchema.safeParse(req.params);
    if (!parsed.success) {
      return res
        .status(400)
        .json({ error: "Identifiant de commande invalide." });
    }

    const result = await cancelPendingOrder({
      orderId: parsed.data.orderId,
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

export async function createCheckoutSessionController(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const parsed = createCheckoutSessionSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        error: "Données invalides",
        details: z.treeifyError(parsed.error),
      });
    }

    const session = await createCheckoutSessionForOrder(
      parsed.data.orderId,
      req.headers.origin,
    );
    return res.status(200).json(session);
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
