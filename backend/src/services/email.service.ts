import { getEmailTransporter } from "../lib/mailer.js";
// TODO [BACK-3] : remplacer cet import si le template final est dans un autre fichier
import { renderVerificationEmail } from "../templates/verificationEmail.template.js";

export interface SendVerificationEmailParams {
  nom: string;
  prenom: string;
  email: string;
  /** Lien de vérification complet ou code temporaire généré côté back ([BACK-5]) */
  tokenOrCode: string;
  expiresInMinutes?: number;
}

export interface SendVerificationEmailResult {
  messageId: string;
  to: string;
  from: string;
  subject: string;
}

/**
 * [BACK-7] Envoie l'email de vérification citoyenne via le transporteur SMTP (mailer.ts).
 */
export async function sendVerificationEmail({
  nom,
  prenom,
  email,
  tokenOrCode,
  expiresInMinutes = 15,
}: SendVerificationEmailParams): Promise<SendVerificationEmailResult> {
  const normalizedEmail = email.trim().toLowerCase();

  if (!normalizedEmail) {
    throw new Error("[email.service] Adresse email destinataire manquante.");
  }

  const from = (process.env.MAIL_FROM ?? "La Colonie <onboarding@resend.dev>").trim();

  const { subject, html, text } = renderVerificationEmail({
    nom,
    prenom,
    tokenOrCode,
    expiresInMinutes,
  });

  // Réutilise le singleton SMTP configuré dans lib/mailer.ts (TLS vérifié par défaut)
  const transporter = getEmailTransporter();

  const info = await transporter.sendMail({
    from,
    to: normalizedEmail,
    subject,
    text,
    html,
  });

  return {
    messageId: info.messageId,
    to: normalizedEmail,
    from,
    subject,
  };
}

/*
 * TODO [BACK-5] : exemple d'appel dans src/routes/auth/register.ts après création du user + token :
 *
 * import { sendVerificationEmail } from "../../services/email.service.js";
 *
 * await sendVerificationEmail({
 *   nom: createdUser.lastName,
 *   prenom: createdUser.firstName,
 *   email: createdUser.email,
 *   tokenOrCode: verificationLinkOrCode,
 * });
 */
