import { z } from "zod";

const emailSchema = z
  .string()
  .trim()
  .max(320, "Adresse email trop longue")
  .pipe(z.email("Adresse email invalide"));

const passwordSchema = z
  .string()
  .min(8, "Le mot de passe doit contenir au moins 8 caractères")
  .max(128, "Le mot de passe ne doit pas dépasser 128 caractères");

export const registerSchema = z.object({
  email: emailSchema,
  firstName: z
    .string()
    .trim()
    .min(2, "Le prénom doit contenir au moins 2 caractères")
    .max(100, "Le prénom ne doit pas dépasser 100 caractères"),
  lastName: z
    .string()
    .trim()
    .min(2, "Le nom doit contenir au moins 2 caractères")
    .max(100, "Le nom ne doit pas dépasser 100 caractères"),
  password: passwordSchema,
});

export const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, "Le mot de passe est requis"),
});

export interface ChallengeResult {
  success: boolean;
  message?: string;
  userId?: string;
  token?: string;
}

export const forgotPasswordSchema = z.object({
  email: emailSchema,
});

export const resetPasswordSchema = z.object({
  token: z.string().trim().min(1, "Le jeton est requis"),
  newPassword: passwordSchema,
});

export const verifyTokenQuerySchema = z.object({
  token: z.string().trim().min(1, "Le token de vérification valide est requis"),
});

export const verifyCodeSchema = z.object({
  userId: z.uuid("L'identifiant utilisateur doit être un UUID valide"),
  code: z
    .string()
    .trim()
    .regex(/^\d{6}$/, "Code à 6 chiffres requis"),
});

export const userIdBodySchema = z.object({
  userId: z.uuid("L'identifiant utilisateur doit être un UUID valide"),
});

export const resendVerificationEmailSchema = z.object({
  email: emailSchema,
});

export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
