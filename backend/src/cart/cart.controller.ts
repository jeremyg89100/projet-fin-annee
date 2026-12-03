import type { Request, Response, NextFunction } from "express";
import { CartService } from "./cart.service.js";

export interface AuthenticatedSessionUser {
  userId: string;
  role?: string;
}

function resolveAuthenticatedUserId(request: Request): string | undefined {
  const sessionData = request as unknown as {
    user?: AuthenticatedSessionUser;
    userId?: string;
  };

  const resolvedUserId = sessionData.user?.userId ?? sessionData.userId;

  if (typeof resolvedUserId === "string" && resolvedUserId.trim().length > 0) {
    return resolvedUserId.trim();
  }

  return undefined;
}

export class CartController {
  private readonly cartService: CartService;

  // Injection de CartService
  constructor(cartService = new CartService()) {
    this.cartService = cartService;
  }

  validateItem = async (
    request: Request,
    response: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      const authenticatedUserId = resolveAuthenticatedUserId(request);

      if (!authenticatedUserId) {
        response.status(401).json({
          message: "Authentification requise",
        });
        return;
      }

      const targetProductId =
        typeof request.body?.productId === "string"
          ? request.body.productId.trim()
          : "";
      const requestedQuantity = Number(request.body?.quantity);
      const currentCartQuantity =
        request.body?.currentCartQuantity !== undefined
          ? Number(request.body.currentCartQuantity)
          : 0;

      if (!targetProductId) {
        response.status(400).json({
          message: "L'identifiant du produit est requis",
        });
        return;
      }

      const validatedCartItem = await this.cartService.validateItemCart({
        userId: authenticatedUserId,
        productId: targetProductId,
        quantity: requestedQuantity,
        currentCartQuantity,
      });

      response.status(200).json({
        item: validatedCartItem,
      });
    } catch (error) {
      if (error instanceof Error) {
        switch (error.message) {
          case "INVALID_QUANTITY":
          case "INVALID_CURRENT_QUANTITY":
            response.status(400).json({
              message: "La quantité demandée est invalide",
            });
            return;
          case "PRODUCT_NOT_FOUND":
            response.status(404).json({
              message: "Produit introuvable ou indisponible",
            });
            return;
          case "INSUFFICIENT_STOCK":
            response.status(409).json({
              message: "Stock insuffisant pour la quantité demandée",
            });
            return;
        }
      }

      next(error);
    }
  };
}