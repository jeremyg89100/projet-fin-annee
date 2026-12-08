import { z } from "zod";

export const likeParamsSchema = z.object({
  productId: z.uuid("productId doit être un UUID valide"),
});
