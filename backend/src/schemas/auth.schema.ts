import { z } from "zod";

export const registerSchema = z.object({
  email: z
    .string()
    .trim()
    .max(320, "Adresse email trop longue")
    .pipe(z.email("Adresse email invalide")),
  firstName: z
    .string()
    .trim()
    .min(2, "Le prénom doit contenir au moins 2 caractères")
    .max(100, "Le prénom ne doit pas dépasser 50 caractères"),
  lastName: z
    .string()
    .trim()
    .min(2, "Le nom doit contenir au moins 2 caractères")
    .max(100, "Le nom ne doit pas dépasser 50 caractères"),
  password: z
    .string()
    .min(8, "Le mot de passe doit contenir au moins 8 caractères")
    .max(128, "Le mot de passe ne doit pas dépasser 50 caractères"),
});

export const loginSchema = z.object({
  email: z
    .string()
    .trim()
    .max(320, "Adresse email trop longue")
    .pipe(z.email("Adresse email invalide")),
  password: z.string().min(1, "Le mot de passe est requis"),
});

export const forgotPasswordSchema = z.object({
  email: z
    .string()
    .trim()
    .max(320, "Adresse email trop longue")
    .pipe(z.email("Adresse email invalide")),
});

export const resetPasswordSchema = z.object({
  token: z.string().min(1, "Le jeton est requis"),
  newPassword: z
    .string()
    .min(8, "Le mot de passe doit contenir au moins 8 caractères")
    .max(128, "Le mot de passe ne doit pas dépasser 128 caractères"),
});
