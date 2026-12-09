import { z } from "zod";

export const pollParamsSchema = z.object({
  id: z.string().uuid("L'identifiant du vote doit être un UUID valide"),
});

export const createPollSchema = z.object({
  title: z
    .string()
    .trim()
    .min(3, "Le titre doit contenir au moins 3 caractères")
    .max(200, "Le titre ne peut pas dépasser 200 caractères"),
  description: z
    .string()
    .trim()
    .max(2000, "La description est trop longue")
    .optional(),
  options: z
    .array(
      z
        .string()
        .trim()
        .min(1, "Une option ne peut pas être vide")
        .max(200, "Une option ne peut pas dépasser 200 caractères"),
    )
    .min(2, "Un vote doit proposer au moins 2 options")
    .max(20, "Un vote ne peut pas dépasser 20 options")
    .refine(
      (opts) => {
        const normalized = opts.map((o) => o.toLowerCase());
        return new Set(normalized).size === normalized.length;
      },
      { message: "Chaque option doit être unique" },
    ),
  closesAt: z
    .string()
    .datetime({ offset: true, message: "Date de fin ISO invalide" })
    .transform((val) => new Date(val))
    .refine((date) => date.getTime() > Date.now(), {
      message: "La date de fin doit être dans le futur",
    })
    .optional()
    .nullable(),
});

export const votePollSchema = z.object({
  optionId: z
    .string()
    .uuid("L'identifiant de l'option doit être un UUID valide"),
});

export const updatePollDurationSchema = z
  .object({
    closesAt: z
      .string()
      .datetime({ offset: true, message: "Date de fin ISO invalide" })
      .transform((val) => new Date(val))
      .nullable()
      .optional(),
    addMinutes: z
      .number()
      .int("Le nombre de minutes doit être un entier")
      .refine((n) => n !== 0, "La modification de durée ne peut pas être nulle")
      .optional(),
  })
  .refine(
    (data) => data.closesAt !== undefined || data.addMinutes !== undefined,
    {
      message:
        "Vous devez fournir soit une nouvelle date (closesAt), soit une variation en minutes (addMinutes)",
    },
  );

export const listPollsQuerySchema = z.object({
  since: z
    .string()
    .datetime({ offset: true, message: "Paramètre 'since' ISO invalide" })
    .transform((val) => new Date(val))
    .optional(),
});

export type CreatePollInput = z.infer<typeof createPollSchema>;
export type VotePollInput = z.infer<typeof votePollSchema>;
export type UpdatePollDurationInput = z.infer<typeof updatePollDurationSchema>;

export interface FormattedPollOption {
  id: string;
  label: string;
  votesCount: number;
}

export interface FormattedPoll {
  id: string;
  title: string;
  description: string | null;
  status: "OPEN" | "CLOSED";
  closesAt: string | null;
  remainingMs: number | null;
  createdAt: string;
  createdBy: {
    id: string;
    firstName: string;
    lastName: string;
  };
  totalVotes: number;
  hasVoted: boolean;
  myOptionId: string | null;
  options: FormattedPollOption[];
}

export interface PollWithDetails {
  id: string;
  title: string;
  description: string | null;
  status: "OPEN" | "CLOSED";
  closesAt: Date | null;
  createdAt: Date;
  createdBy: {
    id: string;
    firstName: string;
    lastName: string;
  };
  options: {
    id: string;
    label: string;
    _count: { votes: number };
  }[];
  votes: { optionId: string }[];
}
