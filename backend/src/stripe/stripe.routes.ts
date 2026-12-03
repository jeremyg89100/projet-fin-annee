import express, { Router } from "express";
import {
  createCheckoutSessionController,
  stripeWebhookController,
} from "./stripe.controller.js";

export const stripeWebhookRouter = Router();
stripeWebhookRouter.post(
  "/webhook",
  express.raw({ type: "application/json" }),
  stripeWebhookController,
);

export const stripeRouter = Router();
stripeRouter.post("/checkout-session", createCheckoutSessionController);
