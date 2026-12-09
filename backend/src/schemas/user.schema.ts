import { z } from "zod";

export const updateProfileSchema = z.object({
  email: z
    .string()
    .trim()
    .max(320, "L'adresse email ne peut pas dépasser 320 caractères.")
    .toLowerCase()
    .pipe(z.email("Adresse email invalide.")),
});

export type UpdateProfileDto = z.infer<typeof updateProfileSchema>;

export const updatePasswordSchema = z.object({
  oldPassword: z.string().min(1, "L'ancien mot de passe est requis."),
  newPassword: z
    .string()
    .min(8, "Le nouveau mot de passe doit contenir au moins 8 caractères.")
    .max(128, "Le nouveau mot de passe ne doit pas dépasser 128 caractères."),
});

export type UpdatePasswordDto = z.infer<typeof updatePasswordSchema>;

export const toggle2FaSchema = z.object({
  password: z
    .string()
    .min(1, "Le mot de passe est requis pour modifier la 2FA."),
});

export type Toggle2FaDto = z.infer<typeof toggle2FaSchema>;

export const deleteAccountSchema = z.object({
  password: z
    .string()
    .min(1, "Le mot de passe est requis pour supprimer le compte."),
});

export type DeleteAccountDto = z.infer<typeof deleteAccountSchema>;

export interface ValidateUserOptions {
  requirePasswordHash?: boolean;
}
