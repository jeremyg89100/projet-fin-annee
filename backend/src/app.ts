import express from "express";
import authRouter from "./auth/auth.routes.js";

// L'application Express, SANS écoute réseau : importable par les tests (supertest).
export const app = express();

app.use(express.json());

// Route de test rapide
app.get("/health", (_req, res) => {
  res.json({ status: "ok" });
});

// Montage des routes d'authentification -> POST /api/auth/register
app.use("/api/v1/auth", authRouter);
