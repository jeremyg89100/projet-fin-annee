import { z } from "zod";
import dotenv from "dotenv";

dotenv.config();

const envSchema = z.object({
  NODE_ENV: z
    .enum(["development", "production", "test"])
    .default("development"),
  PORT: z.coerce.number().default(3000),
  DATABASE_URL: z
    .string()
    .url("DATABASE_URL doit être une URL de connexion valide"),
  JWT_SECRET: z
    .string()
    .min(32, "JWT_SECRET doit comporter au moins 32 caractères"),
  FRONTEND_URL: z.string().url().default("http://127.0.0.1:5173"),
  STRIPE_SECRET_KEY: z
    .string()
    .startsWith("sk_", "Clé Stripe invalide")
    .optional(),
  STRIPE_WEBHOOK_SECRET: z
    .string()
    .startsWith("whsec_", "Secret webhook stripe invalide")
    .optional(),
});

const parsedEnv = envSchema.safeParse(process.env);

if (!parsedEnv.success) {
  console.error(
    "Configuration invalide au démarrage (variables d'environnement) :",
  );
  console.error(parsedEnv.error.format());
  process.exit(1);
}

export const env = parsedEnv.data;
