import { Redis } from 'ioredis';
import { Queue, Worker, UnrecoverableError } from 'bullmq';
import { getEmailTransporter, isTemporarySmtpError } from '../lib/mailer.js';
import { buildMailRegisterHtml } from '../templates/mailRegister.js';

export interface VerificationEmailJobData {
  recipientEmail: string;
  nom: string;
  prenom: string;
  tokenOrCode: string;
}

const redisClient = new Redis({
  host: (process.env.REDIS_HOST ?? '127.0.0.1').trim(),
  port: Number(process.env.REDIS_PORT ?? 6379),
  password: process.env.REDIS_PASSWORD?.trim() || undefined,
  maxRetriesPerRequest: null,
});

export const verificationEmailQueue = new Queue<VerificationEmailJobData>('email-verification', {
  connection: redisClient,
  defaultJobOptions: {
    attempts: 5,
    backoff: {
      type: 'exponential',
      delay: 2000,
    },
    removeOnComplete: 100,
    removeOnFail: 500,
  },
});

export function startVerificationEmailWorker(): Worker<VerificationEmailJobData> {
  const emailWorker = new Worker<VerificationEmailJobData>(
    'email-verification',
    async (job) => {
      const { recipientEmail, nom, prenom, tokenOrCode } = job.data;

      const htmlContent = buildMailRegisterHtml({ nom, prenom, tokenOrCode });
      const fullName = `${prenom} ${nom}`.trim();
      const plainTextContent = `Hello, ${fullName}\n\nVerify your email: ${tokenOrCode}`;

      try {
        const transporter = getEmailTransporter();
        const senderAddress = process.env.SMTP_FROM ?? 'onboarding@resend.dev';

        await transporter.sendMail({
          from: senderAddress,
          to: recipientEmail,
          subject: 'Verify your email',
          html: htmlContent,
          text: plainTextContent,
        });
      } catch (error) {
        if (!isTemporarySmtpError(error)) {
          throw new UnrecoverableError(
            `Erreur SMTP permanente pour ${recipientEmail} : ${error instanceof Error ? error.message : String(error)}`
          );
        }
        throw error;
      }
    },
    { connection: redisClient }
  );

  emailWorker.on('failed', (job, error) => {
    console.error(
      `[email-worker] Échec du job ${job?.id ?? 'inconnu'} (tentative ${job?.attemptsMade ?? 0}) :`,
      error
    );
  });

  emailWorker.on('error', (error) => {
    console.error('[email-worker] Erreur worker / connexion Redis :', error);
  });

  return emailWorker;
}