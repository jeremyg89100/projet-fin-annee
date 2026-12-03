import express from "express";
import authRouter from "./auth/auth.routes.js";
import userRouter from "./user/user.routes.js";
import { stripeRouter, stripeWebhookRouter } from "./stripe/stripe.routes.js";
import invoiceRouter from "./invoices/invoice.routes.js";

// L'application Express, SANS écoute réseau : importable par les tests (supertest).
export const app = express();

app.set("trust proxy", 1);

app.use("/api/v1/stripe", stripeWebhookRouter);

app.use(express.json());

app.use("/api/v1/invoices", invoiceRouter);

app.use("/api/v1/stripe", stripeRouter);

// Route de test rapide
app.get("/health", (_req, res) => {
  res.json({ status: "ok" });
});

// Routes d'authentification -> POST /api/v1/auth/register, /login, ...
app.use("/api/v1/auth", authRouter);

// Routes utilisateur -> GET /api/v1/dashboard
app.use("/api/v1", userRouter);
