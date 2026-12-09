import { z } from "zod";

export const createUserRequestSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Le nom doit comporter au moins 2 caractères")
    .max(150),
  email: z
    .string()
    .trim()
    .max(320, "Adresse email trop longue")
    .toLowerCase()
    .pipe(z.email("Format d'email invalide")),
  subject: z
    .string()
    .trim()
    .min(3, "Le sujet doit comporter au moins 3 caractères")
    .max(200),
  message: z
    .string()
    .trim()
    .min(10, "Le message doit comporter au moins 10 caractères")
    .max(5000),
});

export const userRequestIdParamsSchema = z.object({
  id: z.uuid("L'identifiant fourni est invalide"),
});

export const userRequestQuerySchema = z.object({
  page: z.coerce.number().int().positive().default(1),
});

export type CreateUserRequestInput = z.infer<typeof createUserRequestSchema>;
