import { z } from "zod";

export const likeParamsSchema = z.object({
  // Vérifie que l'identifiant du produit passé en paramètre est un UUID bien formé
  productId: z.uuid("productId doit être un UUID valide"),
});