import { Redis } from "ioredis";
import { Queue, Worker, UnrecoverableError } from "bullmq";
import { getEmailTransporter, isTemporarySmtpError } from "../lib/mailer.js";
import { buildMailRegisterHtml } from "../templates/mailRegister.js";
import { buildMailForgottenPasswordHtml } from "../templates/forgottenPassword.js";
import { buildMailVerificationHtml } from "../templates/mailVerification.js";

export interface VerificationEmailJobData {
  recipientEmail: string;
  nom: string;
  prenom: string;
  tokenOrCode: string;
  type?: "REGISTER" | "FORGOT_PASSWORD" | "2FA";
}

const redisClient = new Redis({
  host: (process.env.REDIS_HOST ?? "127.0.0.1").trim(),
  port: Number(process.env.REDIS_PORT ?? 6379),
  password: process.env.REDIS_PASSWORD?.trim() || undefined,
  maxRetriesPerRequest: null,
});

export const verificationEmailQueue = new Queue<VerificationEmailJobData>(
  "email-verification",
  {
    connection: redisClient,
    defaultJobOptions: {
      attempts: 5,
      backoff: {
        type: "exponential",
        delay: 2000,
      },
      removeOnComplete: 100,
      removeOnFail: 500,
    },
  },
);

export function startVerificationEmailWorker(): Worker<VerificationEmailJobData> {
  const emailWorker = new Worker<VerificationEmailJobData>(
    "email-verification",
    async (job) => {
      const { recipientEmail, nom, prenom, tokenOrCode, type } = job.data;
      const fullName = `${prenom} ${nom}`.trim();

      let htmlContent = "";
      let subject = "";
      let plainTextContent = "";

      const isForgotPassword =
        job.name === "send-reset-password-email" || type === "FORGOT_PASSWORD";
      const is2FA = job.name === "send-2fa-code" || type === "2FA";

      if (isForgotPassword) {
        subject = "Réinitialisation de votre mot de passe";
        htmlContent = buildMailForgottenPasswordHtml({
          tokenOrCode,
          prenom,
          nom,
        });
        plainTextContent = `Bonjour ${fullName},\n\nPour réinitialiser votre mot de passe : ${tokenOrCode}`;
      } else if (is2FA) {
        subject = "Votre code de vérification 2FA";
        htmlContent = buildMailVerificationHtml({
          tokenOrCode,
          prenom,
          nom,
        });
        plainTextContent = `Bonjour ${fullName},\n\nVotre code de connexion 2FA est : ${tokenOrCode}`;
      } else {
        subject = "Vérifiez votre adresse email";
        htmlContent = buildMailRegisterHtml({ nom, prenom, tokenOrCode });
        plainTextContent = `Hello ${fullName},\n\nVerify your email: ${tokenOrCode}`;
      }

      try {
        const transporter = getEmailTransporter();
        const senderAddress = process.env.SMTP_FROM ?? "onboarding@resend.dev";

        await transporter.sendMail({
          from: senderAddress,
          to: recipientEmail,
          subject,
          html: htmlContent,
          text: plainTextContent,
        });
      } catch (error) {
        if (!isTemporarySmtpError(error)) {
          throw new UnrecoverableError(
            `Erreur SMTP permanente pour ${recipientEmail} : ${
              error instanceof Error ? error.message : String(error)
            }`,
          );
        }
        throw error;
      }
    },
    { connection: redisClient },
  );

  emailWorker.on("failed", (job, error) => {
    console.error(
      `[email-worker] Échec du job ${job?.id ?? "inconnu"} (tentative ${
        job?.attemptsMade ?? 0
      }) :`,
      error,
    );
  });

  emailWorker.on("error", (error) => {
    console.error("[email-worker] Erreur worker / connexion Redis :", error);
  });

  return emailWorker;
}
