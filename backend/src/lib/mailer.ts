import nodemailer, { type Transporter } from 'nodemailer';

let cachedEmailTransporter: Transporter | null = null;

interface SmtpConfiguration {
  host: string;
  port: number;
  secure: boolean;
  user: string;
  pass: string;
  connectionTimeoutMs: number; // [AJOUT] Timeout connexion TCP SMTP
  greetingTimeoutMs: number; // [AJOUT] Timeout bannière d'accueil SMTP
  socketTimeoutMs: number; // [AJOUT] Timeout inactivité socket SMTP
}

// [AJOUT] Structure d'erreur SMTP pour inspecter code réseau et responseCode (4xx / 5xx)
export interface SmtpErrorLike {
  code?: string;
  responseCode?: number;
  message?: string;
}

// [AJOUT] Parse un entier positif depuis l'environnement avec valeur de repli
function parsePositiveInt(rawValue: string | undefined, fallbackValue: number): number {
  if (!rawValue) {
    return fallbackValue;
  }
  const parsed = Number(rawValue.trim());
  return Number.isInteger(parsed) && parsed > 0 ? parsed : fallbackValue;
}

function readSmtpConfiguration(): SmtpConfiguration {
  const host = (process.env.SMTP_HOST ?? 'smtp.resend.com').trim();
  const port = parsePositiveInt(process.env.SMTP_PORT, 465); // [MODIF] Utilise parsePositiveInt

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

  return {
    host,
    port,
    secure,
    user,
    pass,
    connectionTimeoutMs: parsePositiveInt(process.env.SMTP_CONNECTION_TIMEOUT_MS, 10_000), // [AJOUT]
    greetingTimeoutMs: parsePositiveInt(process.env.SMTP_GREETING_TIMEOUT_MS, 10_000), // [AJOUT]
    socketTimeoutMs: parsePositiveInt(process.env.SMTP_SOCKET_TIMEOUT_MS, 15_000), // [AJOUT]
  };
}

export function getEmailTransporter(): Transporter {
  if (cachedEmailTransporter) {
    return cachedEmailTransporter;
  }

  const smtpConfig = readSmtpConfiguration();

  cachedEmailTransporter = nodemailer.createTransport({
    host: smtpConfig.host,
    port: smtpConfig.port,
    secure: smtpConfig.secure,
    connectionTimeout: smtpConfig.connectionTimeoutMs, // [AJOUT] Évite de bloquer si la connexion traîne
    greetingTimeout: smtpConfig.greetingTimeoutMs, // [AJOUT] Évite de bloquer si le greeting SMTP traîne
    socketTimeout: smtpConfig.socketTimeoutMs, // [AJOUT] Évite de bloquer si le socket devient inactif
    auth: {
      user: smtpConfig.user,
      pass: smtpConfig.pass,
    },
  });

  return cachedEmailTransporter;
}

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

// [AJOUT] Identifie les erreurs temporaires (timeouts réseau ou réponses SMTP 4xx) pour déclencher un retry
export function isTemporarySmtpError(error: unknown): boolean {
  const smtpError = (error ?? {}) as SmtpErrorLike;
  const code = (smtpError.code ?? '').toUpperCase();

  if (
    code === 'ETIMEDOUT' ||
    code === 'ECONNRESET' ||
    code === 'ECONNREFUSED' ||
    code === 'EAI_AGAIN' ||
    code === 'ESOCKET'
  ) {
    return true;
  }

  if (typeof smtpError.responseCode === 'number') {
    return smtpError.responseCode >= 400 && smtpError.responseCode < 500;
  }

  return typeof smtpError.message === 'string' && /\b4\d{2}\b/.test(smtpError.message);
}