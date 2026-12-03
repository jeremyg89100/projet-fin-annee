import type { NextFunction, Request, Response } from "express";
import { z } from "zod";
import {
  createCheckoutSessionForOrder,
  handleStripeWebhook,
  StripeServiceError,
} from "./stripe.service.js";

const createCheckoutSessionSchema = z.object({
  orderId: z.uuid("orderId doit être un UUID valide"),
});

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

    const session = await createCheckoutSessionForOrder(parsed.data.orderId);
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
