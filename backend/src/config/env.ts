import { z } from "zod";
import dotenv from "dotenv";

dotenv.config();

const isTest = process.env.VITEST === "true" || process.env.NODE_ENV === "test";

const envSchema = z.object({
  NODE_ENV: z
    .enum(["development", "production", "test"])
    .default("development"),
  PORT: z.coerce.number().default(3000),
  DATABASE_URL: z.url("DATABASE_URL doit être une URL de connexion valide"),
  JWT_SECRET: z
    .string()
    .min(32, "JWT_SECRET doit comporter au moins 32 caractères"),
  FRONTEND_URL: z.url().default("http://127.0.0.1:5173"),
  STRIPE_SECRET_KEY: z
    .string()
    .startsWith("sk_", "Clé Stripe invalide")
    .optional(),
  STRIPE_WEBHOOK_SECRET: z
    .string()
    .startsWith("whsec_", "Secret webhook stripe invalide")
    .optional(),
});

const rawEnv: Record<string, string | undefined> = { ...process.env };

if (isTest) {
  rawEnv.NODE_ENV = "test";
  rawEnv.DATABASE_URL ||= "postgresql://test:test@localhost:5432/test";
  rawEnv.JWT_SECRET ||= "test-jwt-secret-minimum-32-characters-long";
}

const parsedEnv = envSchema.safeParse(rawEnv);

if (!parsedEnv.success) {
  console.error(
    "Configuration invalide au démarrage (variables d'environnement) :",
  );
  console.error(z.treeifyError(parsedEnv.error));
  process.exit(1);
}

export const env = parsedEnv.data;
