import { z } from "zod";

function parseNumericInput(value: unknown): unknown {
  if (typeof value === "number") return value;
  if (typeof value === "string" && value.trim() !== "") {
    return Number(value);
  }
  return undefined;
}

export const productIdSchema = z.uuid("productId doit être un UUID valide");

export const updateProductSchema = z.object({
  name: z.string().trim().min(1, "Le nom du produit est requis"),
  currentPrice: z.preprocess(
    parseNumericInput,
    z.number().min(0, "Le prix doit être positif ou nul"),
  ),
  description: z.string().nullable().optional().default(null),
  imageUrl: z.string().max(500).nullable().optional(),
  stockQuantity: z.preprocess(
    parseNumericInput,
    z
      .number()
      .int("Le stock doit être un entier")
      .min(0, "Le stock ne peut pas être négatif"),
  ),
  imageUrl: z.string().trim().min(1).nullable().optional(),
});

export type UpdateProductInput = z.infer<typeof updateProductSchema>;

export const createProductSchema = z.object({
  name: z.string().min(1).max(100),
  currentPrice: z.number().min(0),
  stockQuantity: z.number().int().min(0),
  description: z.string().nullable().default(null),
  imageUrl: z.string().max(500).nullable().optional(),
  type: z.enum(["ALIMENTAIRE", "EQUIPEMENT", "AUTRE"]).default("AUTRE"),
});

export type PrismaTrend = "UP" | "DOWN" | "FLAT";

export interface ComputeNextPriceParams {
  basePrice: number;
  currentPrice: number;
  viewsCount: number;
  purchasesCount: number;
  stockQuantity: number;
  referenceStock: number;
}

export interface PricingResult {
  previousPrice: number;
  currentPrice: number;
  trend: PrismaTrend;
}

export interface ProductFormatInput {
  id: string;
  name: string;
  description: string | null;
  imageUrl: string | null;
  stockQuantity: number;
  referenceStock: number;
  basePrice: unknown;
  currentPrice: unknown;
  previousPrice: unknown;
  trend: string;
  viewsCount: number;
  purchasesCount: number;
  updatedAt: Date;
}
