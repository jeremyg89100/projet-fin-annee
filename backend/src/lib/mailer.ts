import nodemailer, { type Transporter } from "nodemailer";

// Garde une seule instance de transporteur en mémoire pour éviter de recréer des connexions SMTP à chaque envoi d'email
let cachedEmailTransporter: Transporter | null = null;

interface SmtpConfiguration {
  host: string;
  port: number;
  secure: boolean;
  user: string;
  pass: string;
  connectionTimeoutMs: number;
  greetingTimeoutMs: number;
  socketTimeoutMs: number;
}

export interface SmtpErrorLike {
  code?: string;
  responseCode?: number;
  message?: string;
}

// Sécurise la lecture des variables d'environnement numériques en retombant sur une valeur par défaut si absente ou invalide
function parsePositiveInt(
  rawValue: string | undefined,
  fallbackValue: number,
): number {
  if (!rawValue) {
    return fallbackValue;
  }
  const parsed = Number(rawValue.trim());
  return Number.isInteger(parsed) && parsed > 0 ? parsed : fallbackValue;
}

// Centralise la config SMTP et bloque tôt au démarrage si la clé API/mot de passe est manquante
function readSmtpConfiguration(): SmtpConfiguration {
  const host = (process.env.SMTP_HOST ?? "smtp.gmail.com").trim();
  const port = parsePositiveInt(process.env.SMTP_PORT, 465);

  // Active TLS direct par défaut sur le port 465, ou selon la variable explicite SMTP_SECURE
  const secure =
    process.env.SMTP_SECURE !== undefined
      ? process.env.SMTP_SECURE.trim().toLowerCase() === "true"
      : port === 465;

  const user = (process.env.SMTP_USER ?? "gmail").trim();
  const pass = (process.env.SMTP_PASS ?? "").trim();

  if (!pass) {
    throw new Error(
      "[mailer] La variable d’environnement SMTP_PASS est manquante.",
    );
  }

  return {
    host,
    port,
    secure,
    user,
    pass,
    connectionTimeoutMs: parsePositiveInt(
      process.env.SMTP_CONNECTION_TIMEOUT_MS,
      10_000,
    ),
    greetingTimeoutMs: parsePositiveInt(
      process.env.SMTP_GREETING_TIMEOUT_MS,
      10_000,
    ),
    socketTimeoutMs: parsePositiveInt(
      process.env.SMTP_SOCKET_TIMEOUT_MS,
      15_000,
    ),
  };
}

// Fournit le transporteur Nodemailer prêt à l'emploi avec des timeouts bornés pour qu'un serveur SMTP lent ne bloque pas les workers
export function getEmailTransporter(): Transporter {
  if (cachedEmailTransporter) {
    return cachedEmailTransporter;
  }

  const smtpConfig = readSmtpConfiguration();

  cachedEmailTransporter = nodemailer.createTransport({
    host: smtpConfig.host,
    port: smtpConfig.port,
    secure: smtpConfig.secure,
    connectionTimeout: smtpConfig.connectionTimeoutMs,
    greetingTimeout: smtpConfig.greetingTimeoutMs,
    socketTimeout: smtpConfig.socketTimeoutMs,
    auth: {
      user: smtpConfig.user,
      pass: smtpConfig.pass,
    },
  });

  return cachedEmailTransporter;
}

// Permet de tester la connectivité et l'authentification SMTP sans faire planter l'app si ça échoue
export async function verifyEmailTransporter(): Promise<boolean> {
  if (process.env.BREVO_API_KEY?.trim()) {
    console.info("[mailer] Mode API HTTPS Brevo activé.");
    return true;
  }

  try {
    const transporter = getEmailTransporter();
    await transporter.verify();
    console.info(
      "[mailer] Connexion et authentification SMTP validées avec succès.",
    );
    return true;
  } catch (error) {
    console.error(
      "[mailer] Échec de la vérification du transporteur SMTP :",
      error,
    );
    return false;
  }
}

// Permet au worker d'emails de savoir si une erreur vaut un retry (réseau instable ou 4xx SMTP) ou si c'est coté serveur
export function isTemporarySmtpError(error: unknown): boolean {
  const smtpError = (error ?? {}) as SmtpErrorLike;
  const code = (smtpError.code ?? "").toUpperCase();

  // Coupures réseau, DNS ou timeouts qui peuvent changer lors d'une nouvelle tentative
  if (
    code === "ETIMEDOUT" ||
    code === "ECONNRESET" ||
    code === "ECONNREFUSED" ||
    code === "EAI_AGAIN" ||
    code === "ESOCKET"
  ) {
    return true;
  }

  // Les codes SMTP 4xx indiquent une erreur temporaire côté serveur mail
  if (typeof smtpError.responseCode === "number") {
    return smtpError.responseCode >= 400 && smtpError.responseCode < 500;
  }

  return (
    typeof smtpError.message === "string" &&
    /\b4\d{2}\b/.test(smtpError.message)
  );
}
