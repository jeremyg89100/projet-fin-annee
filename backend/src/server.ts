import 'dotenv/config';
import express from 'express';
import { verifyEmailTransporter } from './lib/mailer.js';
import router from './routes/auth/register.js';

const app = express();
const port = Number(process.env.PORT) || 3000;

app.use(express.json());

// Route de test rapide
app.get('/health', (_req, res) => {
  res.json({ status: 'ok' });
});

// Montage des routes d'authentification -> POST http://localhost:3000/api/auth/register
app.use('/api/auth', router);

async function startServer(): Promise<void> {
  const isMailTransporterReady = await verifyEmailTransporter();

  if (!isMailTransporterReady && process.env.SMTP_STRICT_STARTUP === 'true') {
    throw new Error('Démarrage annulé : le transporteur SMTP est indisponible.');
  }

  app.listen(port, () => {
    console.log(`API démarrée sur http://localhost:${port}`);
  });
}

void startServer();