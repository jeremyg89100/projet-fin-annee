import 'dotenv/config';
import { app } from './app.js';
import { verifyEmailTransporter } from './lib/mailer.js';
import { startVerificationEmailWorker } from './queues/checkEmail.queue.js';

const port = Number(process.env.PORT) || 3000;

// Test de fonctionnement au lancement
async function startServer(): Promise<void> {
  const isMailTransporterReady = await verifyEmailTransporter();

  if (!isMailTransporterReady && process.env.SMTP_STRICT_STARTUP === 'true') {
    throw new Error('Démarrage annulé : le transporteur SMTP est indisponible.');
  }

  try {
    startVerificationEmailWorker();
    console.log('[queue] Worker BullMQ démarré.');
  } catch (workerError) {
    console.error('[queue] Impossible de démarrer le worker BullMQ :', workerError);
  }

  app.listen(port, () => {
    console.log(`API démarrée sur http://localhost:${port}`);
  });
}

void startServer();
