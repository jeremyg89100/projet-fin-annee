import nodemailer, { type Transporter } from 'nodemailer';

let cachedEmailTransporter: Transporter | null = null;

interface SmtpConfiguration {
  host: string;
  port: number;
  secure: boolean;
  user: string;
  pass: string;
}

function readSmtpConfiguration(): SmtpConfiguration {
  const host = (process.env.SMTP_HOST ?? 'smtp.resend.com').trim();
  const rawPort = (process.env.SMTP_PORT ?? '465').trim();
  const parsedPort = Number(rawPort);
  const port = Number.isInteger(parsedPort) && parsedPort > 0 ? parsedPort : 465;

  // Port 465 : TLS implicite (secure: true) ; ports 587 / 2587 : STARTTLS (secure: false)
  const secure =
    process.env.SMTP_SECURE !== undefined
      ? process.env.SMTP_SECURE.trim().toLowerCase() === 'true'
      : port === 465;

  const user = (process.env.SMTP_USER ?? 'resend').trim();
  const pass = (process.env.SMTP_PASS ?? '').trim();

  if (!pass) {
    throw new Error(
      '[mailer] La variable d’environnement SMTP_PASS (clé API Resend re_...) est manquante.'
    );
  }

  return { host, port, secure, user, pass };
}

/**
 * Retourne une instance unique (singleton) du transporteur SMTP Nodemailer.
 */
export function getEmailTransporter(): Transporter {
  if (cachedEmailTransporter) {
    return cachedEmailTransporter;
  }

  const smtpConfig = readSmtpConfiguration();

  cachedEmailTransporter = nodemailer.createTransport({
    host: smtpConfig.host,
    port: smtpConfig.port,
    secure: smtpConfig.secure,
    auth: {
      user: smtpConfig.user,
      pass: smtpConfig.pass,
    },
  });

  return cachedEmailTransporter;
}

/**
 * Vérifie la connexion et l'authentification auprès du serveur SMTP sans envoyer d'e-mail.
 */
export async function verifyEmailTransporter(): Promise<boolean> {
  try {
    const transporter = getEmailTransporter();
    await transporter.verify();
    console.info('[mailer] Connexion et authentification SMTP validées avec succès.');
    return true;
  } catch (error) {
    console.error('[mailer] Échec de la vérification du transporteur SMTP :', error);
    return false;
  }
}