import cors from "cors";
import express from "express";
import helmet from "helmet";
import { env } from "./config/env.js";
import authRouter from "./auth/auth.routes.js";
import adminRouter from "./admin/admin.routes.js";
import productRouter from "./products/products.routes.js";
import userRouter from "./user/user.routes.js";
import { stripeRouter, stripeWebhookRouter } from "./stripe/stripe.routes.js";
import invoiceRouter from "./invoices/invoice.routes.js";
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
import { apiLimiter } from "./middlewares/rate-limite.middleware.js";
import pollRouter from "./polls/polls.routes.js";
import { PRODUCT_IMAGES_DIR } from "./lib/upload.js";

export const app = express();

app.set("trust proxy", 1);

// Ca évite la mise en cache des données de réponse du back pour renvoyer des 304
app.set("etag", false);

// On donne les adresse qui sont autorisé a communiqué avec le back
const allowedOrigins = new Set<string>([env.FRONTEND_URL.replace(/\/$/, "")]);
if (env.NODE_ENV !== "production") {
  allowedOrigins.add("http://localhost:5173");
  allowedOrigins.add("http://127.0.0.1:5173");
}

// helmet c'est super trop bien en vrai renseignez vous c'est banger
// l'ajout de crossOrigin tout ca la c'est pour si le front et le back n'ont pas le même origin qu'on puisse import les images quand même
app.use(
  helmet({
    crossOriginResourcePolicy: { policy: "cross-origin" },
  }),
);
app.use(
  cors({
    origin: [...allowedOrigins],
    credentials: true,
  }),
);

app.use("/api/v1/stripe", stripeWebhookRouter);

// petite limite de taille de payload histoire d'éviter les soucis au pire l'utilisateur prends une 413
app.use(express.json({ limit: "100kb" }));
app.use(devLogMiddleware);

// Route de test rapide
app.get("/health", (_req, res) => {
  res.json({ status: "ok" });
});

// on branche express.static pour la prod aussi en gros sur docker ca fonctionne car tout est partagé mais en prod on tape sur dist/
// et c'est figé donc sans ca on prendrai juste des 404
app.use("/assets/products", express.static(PRODUCT_IMAGES_DIR));

// on met en place un rate limite de base sur toute l'api
app.use("/api/v1", apiLimiter);

app.use("/api/v1/auth", authRouter);
app.use("/api/v1/admin", adminRouter);
app.use("/api/v1/users", userRouter);
app.use("/api/v1/products", productRouter);
app.get("/api/v1/home", getHomeProducts);
app.use("/api/v1/orders", orderRouter);
app.use("/api/v1/stripe", stripeRouter);
app.use("/api/v1/invoices", invoiceRouter);
app.use("/api/v1/calendar", calendarRouter);
app.use("/api/v1/notes", notesRouter);
app.use("/api/v1/log-public", publicLogRouter);
app.use("/api/v1/toxicity", toxicityRouter);
app.use("/api/v1/user-requests", userRequestRouter);
app.use("/api/v1/polls", pollRouter);
app.use("/api/polls", apiLimiter, pollRouter);

app.use(devErrorCollector);
app.use(errorMiddleware);
