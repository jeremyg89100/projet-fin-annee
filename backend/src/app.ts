<<<<<<< HEAD
import express from 'express';
import router from './routes/auth/register.js';

// L'application Express, SANS écoute réseau : importable par les tests (supertest).
export const app = express();

app.use(express.json());

// Route de test rapide
app.get('/health', (_req, res) => {
  res.json({ status: 'ok' });
});

// Montage des routes d'authentification -> POST /api/auth/register
app.use('/api/auth', router);
=======
import express from "express";
import authRouter from "./auth/auth.routes.js";
import adminRouter from "./admin/admin.routes.js";
import productRouter from "./products/products.routes.js";
import { cartRouter } from "./cart/cart.routes.js";
import userRouter from "./user/user.routes.js";
import { stripeRouter, stripeWebhookRouter } from "./stripe/stripe.routes.js";
import invoiceRouter from "./invoices/invoice.routes.js";
import { errorMiddleware } from "./middlewares/error.middleware.js";

export const app = express();

app.set("trust proxy", 1);

// Logger : avant toutes les routes
app.use((req, res, next) => {
  next();
});
app.use("/api/v1/stripe", stripeWebhookRouter);

app.use(express.json());

app.use("/api/v1/invoices", invoiceRouter);

app.use("/api/v1/stripe", stripeRouter);

app.use("/api/v1/cart", cartRouter);

// Route de test rapide
app.get("/health", (_req, res) => {
  res.json({ status: "ok" });
});

// Routes d'authentification -> POST /api/v1/auth/register, /login, ...
app.use("/api/v1/auth", authRouter);

//Routes admin
app.use("/api/v1/admin", adminRouter);

//Routes products et productId
app.use("api/v1/products", productRouter);

app.use("/api/v1/users", userRouter);

app.use(errorMiddleware);
>>>>>>> e88ccea5519e39e413819392062c9ae692191b97
