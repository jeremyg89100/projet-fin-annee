import "dotenv/config";
import express from "express";
import { verifyEmailTransporter } from "./lib/mailer.js";
import {
  verificationEmailQueue,
  startVerificationEmailWorker,
} from "./queues/checkEmail.queue.js";
import router from "./routes/auth/register.js";

const app = express();
const port = Number(process.env.PORT) || 3000;

app.use(express.json());

// Route de test
app.get("/health", (_req, res) => {
  res.json({ status: "ok" });
});

// Montage des routes d'authentification
app.use("/api/v1/auth", router);

// Test de fonctionnement au lancement
async function startServer(): Promise<void> {
  const isMailTransporterReady = await verifyEmailTransporter();

  if (!isMailTransporterReady && process.env.SMTP_STRICT_STARTUP === "true") {
    throw new Error(
      "Démarrage annulé : le transporteur SMTP est indisponible.",
    );
  }

  try {
    startVerificationEmailWorker();
    console.log("[queue] Worker BullMQ démarré.");
  } catch (workerError) {
    console.error(
      "[queue] Impossible de démarrer le worker BullMQ :",
      workerError,
    );
  }

  app.listen(port, () => {
    console.log(`API démarrée sur http://localhost:${port}`);
  });
}

void startServer();
