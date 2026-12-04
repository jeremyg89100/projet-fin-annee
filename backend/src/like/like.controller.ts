import type { NextFunction, Response } from "express";
import { z } from "zod";
import type { AuthenticatedRequest } from "../middlewares/auth.middleware.js";
import { LikeServiceError, toggleProductLike } from "./like.service.js";

const likeParamsSchema = z.object({
  productId: z.uuid("productId doit être un UUID valide"),
});

export async function toggleProductLikeController(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
) {
  try {
    const authenticatedUserId = req.user?.userId;
    if (!authenticatedUserId) {
      return res.status(401).json({ error: "Authentification requise." });
    }

    const parsedParams = likeParamsSchema.safeParse(req.params);
    if (!parsedParams.success) {
      return res.status(400).json({
        error: "Identifiant produit invalide.",
        details: z.treeifyError(parsedParams.error),
      });
    }

    const result = await toggleProductLike(
      authenticatedUserId,
      parsedParams.data.productId,
    );

    return res.status(200).json(result);
  } catch (error) {
    if (error instanceof LikeServiceError) {
      return res.status(error.statusCode).json({ error: error.message });
    }
    return next(error);
  }
}