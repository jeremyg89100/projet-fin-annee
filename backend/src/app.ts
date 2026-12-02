import express from 'express';
import router from './routes/auth/register.js';

// L'application Express, SANS écoute réseau : importable par les tests (supertest).
export const app = express();

app.use(express.json());

// Route de test rapide
app.get('/health', (_req, res) => {
  res.json({ status: 'ok' });
});

// Montage des routes d'authentification -> POST /api/auth/register
app.use('/api/auth', router);
