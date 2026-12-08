import express from "express";
import authRouter from "./auth/auth.routes.js";
import adminRouter from "./admin/admin.routes.js";
import productRouter from "./products/products.routes.js";
import userRouter from "./user/user.routes.js";
import { stripeRouter, stripeWebhookRouter } from "./stripe/stripe.routes.js";
import invoiceRouter from "./invoices/invoice.routes.js";
import likeRouter from "./like/like.routes.js";
import { errorMiddleware } from "./middlewares/error.middleware.js";
import { calendarRouter, notesRouter } from "./calendar/calendar.routes.js";
import publicLogRouter from "./logs/publicLog.routes.js";
import orderRouter from "./order/order.routes.js";
import toxicityRouter from "./toxicity/toxicity.routes.js";
import {
  devErrorCollector,
  devLogMiddleware,
} from "./middlewares/devLog.middleware.js";
import userRequestRouter from "./user-request/user-request.routes.js";
import { getHomeProducts } from "./products/products.controller.js";

export const app = express();

app.set("trust proxy", 1);

// Logger : avant toutes les routes
app.use((req, res, next) => {
  next();
});
app.use("/api/v1/stripe", stripeWebhookRouter);

app.use(express.json());

app.use(devLogMiddleware);

app.use("/api/v1/invoices", invoiceRouter);

app.use("/api/v1/stripe", stripeRouter);

app.use("/api/v1/calendar", calendarRouter);

app.use("/api/v1/notes", notesRouter);

app.use("/api/v1/log-public", publicLogRouter);

app.use("/api/v1/toxicity", toxicityRouter);

// Route de test rapide
app.get("/health", (_req, res) => {
  res.json({ status: "ok" });
});

// Routes d'authentification -> POST /api/v1/auth/register, /login, ...
app.use("/api/v1/auth", authRouter);

//Routes admin -> GET /api/v1/admin/users, /products, /orders, /logger-dev, /promo-code
// -> PATCH /api/v1/admin/userRole/:userId
app.use("/api/v1/admin", adminRouter);

//Routes products et productId
app.use("/api/v1/products", productRouter, likeRouter);
// Routes utilisateur -> GET /api/v1/dashboard
app.use("/api/v1", userRouter);
app.use("/api/v1/home", getHomeProducts);
app.use("/api/v1/products", productRouter);

app.use("/api/v1/users", userRouter);

app.use("/api/v1/orders", orderRouter);

app.use("/api/v1/user-requests", userRequestRouter);

app.use(devErrorCollector);
app.use(errorMiddleware);
