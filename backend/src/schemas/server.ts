import 'dotenv/config';
import { app } from '../app.js';
import express from 'express';
import authRouter from '../routes/auth.routes.js';
import userRouter from '../routes/user.routes.js';

const port = Number(process.env.PORT) || 3000;

app.use(express.json());

app.get('/health', (_req, res) => {
  res.json({ status: 'ok' });
});

app.use('/api/auth', authRouter);
app.use('/api', userRouter);

async function startServer(): Promise<void> {
  app.listen(port, () => {
    console.log(`API démarrée sur http://localhost:${port}`);
  });
}

void startServer();
