import express from "express";
import authRouter from "./auth/auth.routes.js";
import adminRouter from "./admin/admin.routes.js"
import productRouter from "./products/products.routes.js"
import { stripeRouter, stripeWebhookRouter } from "./stripe/stripe.routes.js";

// L'application Express, SANS écoute réseau : importable par les tests (supertest).
export const app = express();

app.use("/api/v1/stripe", stripeWebhookRouter);

app.use(express.json());

app.use("/api/v1/stripe", stripeRouter);

// Route de test rapide
app.get("/health", (_req, res) => {
  res.json({ status: "ok" });
});

// Montage des routes d'authentification -> POST /api/auth/register
app.use("/api/v1/auth", authRouter);

//Routes admin
app.use("api/v1/admin", adminRouter);

//Routes products et productId
app.use("api/v1/products", productRouter);
