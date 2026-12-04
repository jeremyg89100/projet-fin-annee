<<<<<<< HEAD
import "dotenv/config";
import { app } from "./app.js";
import { verifyEmailTransporter } from "./lib/mailer.js";
import { startVerificationEmailWorker } from "./queues/checkEmail.queue.js";

const port = Number(process.env.PORT) || 3000;

=======
import 'dotenv/config';
import { createServer } from 'node:http';
import { app } from './app.js';
import { verifyEmailTransporter } from './lib/mailer.js';
import { startVerificationEmailWorker } from './queues/checkEmail.queue.js';
import { createSocketServer } from './socket/index.js';

const port = Number(process.env.PORT) || 3000;

// Test de fonctionnement au lancement
>>>>>>> e88ccea5519e39e413819392062c9ae692191b97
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

  // Socket.IO partage le même serveur HTTP (donc le même port) qu'Express
  const httpServer = createServer(app);
  createSocketServer(httpServer);

  httpServer.listen(port, () => {
    console.log(`API démarrée sur http://localhost:${port}`);
  });
}

void startServer();
