import express, { Router } from "express";
import { authMiddleware } from "../middlewares/auth.middleware.js";
import {
  cancelPendingOrderController,
  createCheckoutFromCartController,
  createCheckoutSessionController,
  stripeWebhookController,
  verifyCheckoutSessionController,
} from "./stripe.controller.js";

export const stripeWebhookRouter = Router();
stripeWebhookRouter.post(
  "/webhook",
  express.raw({ type: "application/json" }),
  stripeWebhookController,
);

export const stripeRouter = Router();
stripeRouter.post(
  "/checkout",
  authMiddleware,
  createCheckoutFromCartController,
);
stripeRouter.get(
  "/session/:sessionId",
  authMiddleware,
  verifyCheckoutSessionController,
);
stripeRouter.post(
  "/orders/:orderId/cancel",
  authMiddleware,
  cancelPendingOrderController,
);
stripeRouter.post(
  "/checkout-session",
  authMiddleware,
  createCheckoutSessionController,
);
