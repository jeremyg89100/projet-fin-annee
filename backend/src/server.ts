import "dotenv/config";
import express from "express";
import { verifyEmailTransporter } from "./lib/mailer.js";
import { startVerificationEmailWorker } from "./queues/checkEmail.queue.js";
import authRouter from "./auth/auth.routes.js";
import userRouter from "./user/user.routes.js";
import { app } from "./app.js";

const port = Number(process.env.PORT) || 3000;
app.set("trust proxy", 1);

app.use(express.json());

// Route de test
app.get("/health", (_req, res) => {
  res.json({ status: "ok" });
});

app.use("/api/v1", authRouter);
app.use("/api/v1", userRouter);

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
