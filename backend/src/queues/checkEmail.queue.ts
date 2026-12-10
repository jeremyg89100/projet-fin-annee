import { Queue, Worker, UnrecoverableError } from "bullmq";
import { AppError } from "../lib/errors.js";
import { getEmailTransporter, isTemporarySmtpError } from "../lib/mailer.js";
import type { VerificationEmailJobData } from "../schemas/queue.schema.js";
import { buildMailRegisterHtml } from "../templates/mailRegister.js";
import { buildMailForgottenPasswordHtml } from "../templates/forgottenPassword.js";
import { buildMailVerificationHtml } from "../templates/mailVerification.js";
import { buildMailInvoiceHtml } from "../templates/mailInvoice.js";

export type { VerificationEmailJobData };

// On initie une connection Redis séparée BullMQ s'en charge auto
const redisConnectionOptions = {
  host: (process.env.REDIS_HOST ?? "127.0.0.1").trim(),
  port: Number(process.env.REDIS_PORT ?? 6379),
  password: process.env.REDIS_PASSWORD?.trim() || undefined,
  maxRetriesPerRequest: null,
};

export const verificationEmailQueue = new Queue<VerificationEmailJobData>(
  "email-verification",
  {
    connection: redisConnectionOptions,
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

async function sendViaBrevoApi(params: {
  apiKey: string;
  from: string;
  to: string;
  subject: string;
  html: string;
  text: string;
  attachments: { filename: string; content: Buffer }[];
}): Promise<void> {
  const payload: Record<string, unknown> = {
    sender: { email: params.from, name: "SteamCity" },
    to: [{ email: params.to }],
    subject: params.subject,
    htmlContent: params.html,
    textContent: params.text,
  };

  if (params.attachments.length > 0) {
    payload.attachment = params.attachments.map((file) => ({
      name: file.filename,
      content: file.content.toString("base64"),
    }));
  }

  const response = await fetch("https://api.brevo.com/v3/smtp/email", {
    method: "POST",
    headers: {
      "api-key": params.apiKey,
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    const bodyText = await response.text().catch(() => "");
    const errorMessage = `Erreur API Brevo (${response.status}) : ${bodyText}`;
    if (
      response.status >= 400 &&
      response.status < 500 &&
      response.status !== 429
    ) {
      throw new UnrecoverableError(errorMessage);
    }
    throw new Error(errorMessage);
  }
}

export function startVerificationEmailWorker(): Worker<VerificationEmailJobData> {
  const emailWorker = new Worker<VerificationEmailJobData>(
    "email-verification",
    async (job) => {
      const { recipientEmail, nom, prenom, tokenOrCode, type, orderId } =
        job.data;
      const fullName = `${prenom} ${nom}`.trim();

      let htmlContent = "";
      let subject = "";
      let plainTextContent = "";
      let attachments: {
        filename: string;
        content: Buffer;
        contentType: string;
      }[] = [];

      const isInvoice = job.name === "send-invoice-email" || type === "INVOICE";
      const isForgotPassword =
        job.name === "send-reset-password-email" || type === "FORGOT_PASSWORD";
      const is2FA = job.name === "send-2fa-code" || type === "2FA";

      if (isInvoice) {
        if (!orderId) {
          throw new UnrecoverableError(
            `orderId manquant pour l'envoi de la facture à ${recipientEmail}.`,
          );
        }

        let invoice: Awaited<
          ReturnType<
            typeof import("../invoices/invoice.service.js").generateInvoicePdfForOrder
          >
        >;
        try {
          const { generateInvoicePdfForOrder } =
            await import("../invoices/invoice.service.js");
          invoice = await generateInvoicePdfForOrder(orderId);
        } catch (error) {
          if (
            error instanceof AppError &&
            (error.statusCode === 400 || error.statusCode === 404)
          ) {
            throw new UnrecoverableError(
              `Facture non générable pour la commande ${orderId} : ${error.message}`,
            );
          }
          throw error;
        }

        subject = `Votre facture SteamCity — ${invoice.invoiceNumber}`;
        htmlContent = buildMailInvoiceHtml({
          prenom,
          nom,
          invoiceNumber: invoice.invoiceNumber,
          orderNumber: invoice.orderNumber,
          issuedAt: invoice.issuedAt,
          totalAmount: invoice.totalAmount,
          currency: invoice.currency,
        });
        plainTextContent = `Bonjour ${fullName},\n\nVotre paiement pour la commande ${invoice.orderNumber} (${invoice.totalAmount.toFixed(2)} ${invoice.currency}) a bien été validé.\nVous trouverez votre facture ${invoice.invoiceNumber} en pièce jointe au format PDF.\n\nMerci pour votre confiance — SteamCity`;
        attachments = [
          {
            filename: invoice.fileName,
            content: invoice.pdfBuffer,
            contentType: "application/pdf",
          },
        ];
      } else if (isForgotPassword) {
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

      // LUI
      try {
        const senderAddress = process.env.SMTP_FROM ?? "onboarding@resend.dev";
        const brevoApiKey = process.env.BREVO_API_KEY?.trim();

        if (brevoApiKey) {
          await sendViaBrevoApi({
            apiKey: brevoApiKey,
            from: senderAddress,
            to: recipientEmail,
            subject,
            html: htmlContent,
            text: plainTextContent,
            attachments,
          });
        } else {
          const transporter = getEmailTransporter();
          await transporter.sendMail({
            from: senderAddress,
            to: recipientEmail,
            subject,
            html: htmlContent,
            text: plainTextContent,
            ...(attachments.length > 0 ? { attachments } : {}),
          });
        }
      } catch (error) {
        if (error instanceof UnrecoverableError) {
          throw error;
        }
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
    { connection: redisConnectionOptions },
  );

  emailWorker.on("failed", (job, error) => {
    console.error(
      `Échec du job ${job?.id ?? "inconnu"} (tentative ${
        job?.attemptsMade ?? 0
      }) :`,
      error,
    );
  });

  emailWorker.on("error", (error) => {
    console.error("Erreur worker / connexion Redis :", error);
  });

  return emailWorker;
}
