import "dotenv/config";
import { createServer } from "node:http";
import { app } from "./app.js";
import { verifyEmailTransporter } from "./lib/mailer.js";
import { startVerificationEmailWorker } from "./queues/checkEmail.queue.js";
import { createSocketServer } from "./socket/index.js";
import { startPriceDecayjob } from "./products/products.service.js";
import { startToxicityMonitor } from "./toxicity/toxicity.service.js";
import { getJwtSecret } from "./lib/jwtSecret.js";

const port = Number(process.env.PORT) || 3000;

// Test de fonctionnement au lancement
async function startServer(): Promise<void> {
  getJwtSecret(); // en production, arrête tout de suite si JWT_SECRET est absent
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

  // Socket.IO partage le même serveur HTTP (donc le même port) qu'Express
  const httpServer = createServer(app);
  const io = createSocketServer(httpServer);
  startToxicityMonitor(io);
  startPriceDecayjob();

  httpServer.listen(port, () => {
    console.log(`API démarrée sur http://127.0.0.1:${port}`);
  });
}

void startServer();
