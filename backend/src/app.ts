
import express from "express";
import authRouter from "./auth/auth.routes.js";

export const app = express();

app.set("trust proxy", 1);

// Logger : avant toutes les routes
app.use((req, res, next) => {
  next();
});

app.use(express.json());

// Route de test
app.get("/health", (_req, res) => {
  res.json({ status: "ok" });
});

// Routes d'authentification
app.use("/api/v1/auth", authRouter);
