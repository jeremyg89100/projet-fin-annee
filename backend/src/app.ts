
import express from "express";
import authRouter from "./auth/auth.routes.js";
import userRouter from "./user/user.routes.js";
import { stripeRouter, stripeWebhookRouter } from "./stripe/stripe.routes.js";

export const app = express();

app.set("trust proxy", 1);

// Logger : avant toutes les routes
app.use((req, res, next) => {
  next();
});
app.use("/api/v1/stripe", stripeWebhookRouter);

app.use(express.json());

// Route de test
app.use("/api/v1/stripe", stripeWebhookRouter);


app.use("/api/v1/stripe", stripeRouter);

// Route de test rapide
app.get("/health", (_req, res) => {
  res.json({ status: "ok" });
});

// Routes d'authentification
// Routes d'authentification -> POST /api/v1/auth/register, /login, ...
app.use("/api/v1/auth", authRouter);

// Routes utilisateur -> GET /api/v1/dashboard
app.use("/api/v1", userRouter);
