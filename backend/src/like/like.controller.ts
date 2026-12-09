import type { NextFunction, Request, Response } from "express";
import { z } from "zod";
import { likeParamsSchema } from "../schemas/like.schema.js";
import { toggleProductLike } from "./like.service.js";

export async function toggleProductLikeController(
  req: Request,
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
    return next(error);
  }
}
