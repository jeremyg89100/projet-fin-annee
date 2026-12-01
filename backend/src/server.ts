import "dotenv/config";
import express from "express";
import router from "./routes/auth/register.js";

const app = express();
const port = Number(process.env.PORT) || 3000;

app.use(express.json());

// Route de test rapide
app.get("/health", (_req, res) => {
  res.json({ status: "ok" });
});

// Montage des routes d'authentification -> POST http://localhost:3000/api/auth/register
app.use("/api/auth", router);

app.listen(port, () => {
  console.log(`API démarrée sur http://localhost:${port}`);
});
