import express, { Router } from "express";
import { authMiddleware } from "../middlewares/auth.middleware.js";
import {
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

stripeRouter.use(authMiddleware);

stripeRouter.get("/session/:sessionId", verifyCheckoutSessionController);

stripeRouter.post("/checkout-session", createCheckoutSessionController);
