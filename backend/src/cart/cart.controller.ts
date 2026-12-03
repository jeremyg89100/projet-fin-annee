import type { Request, Response, NextFunction } from "express";
import { CartService, type CartLineItemInput } from "./cart.service.js";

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

function parseCartLineItemsInput(rawItems: unknown): CartLineItemInput[] | null {
  if (!Array.isArray(rawItems)) {
    return null;
  }

  return rawItems.map((rawItem) => {
    const itemRecord = rawItem as {
      productId?: unknown;
      quantity?: unknown;
    };

    const productId =
      typeof itemRecord?.productId === "string"
        ? itemRecord.productId.trim()
        : "";
    const quantity = Number(itemRecord?.quantity);

    return {
      productId,
      quantity,
    };
  });
}

export class CartController {
  private readonly cartService: CartService;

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
      const existingCartQuantity =
        request.body?.currentCartQuantity !== undefined
          ? Number(request.body.currentCartQuantity)
          : 0;

      if (!targetProductId) {
        response.status(400).json({
          message: "L'identifiant du produit est requis",
        });
        return;
      }

      const validatedCartItem = await this.cartService.validateCartItem({
        userId: authenticatedUserId,
        productId: targetProductId,
        quantity: requestedQuantity,
        existingQuantity: existingCartQuantity,
      });

      response.status(200).json({
        item: validatedCartItem,
      });
    } catch (error) {
      if (error instanceof Error) {
        switch (error.message) {
          case "INVALID_QUANTITY":
          case "INVALID_EXISTING_QUANTITY":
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

  calculateCart = async (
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

      const parsedCartItems = parseCartLineItemsInput(request.body?.items);

      if (!parsedCartItems) {
        response.status(400).json({
          message: "La liste des articles du panier est invalide",
        });
        return;
      }

      const promoCode =
        typeof request.body?.promoCode === "string"
          ? request.body.promoCode
          : undefined;

      const cartTotals = await this.cartService.calculateCartTotals(
        parsedCartItems,
        promoCode,
      );

      response.status(200).json({
        cart: cartTotals,
      });
    } catch (error) {
      if (error instanceof Error) {
        switch (error.message) {
          case "INVALID_CART_ITEMS":
          case "INVALID_QUANTITY":
            response.status(400).json({
              message: "Les données du panier ou des quantités sont invalides",
            });
            return;
          case "PRODUCT_NOT_FOUND":
            response.status(404).json({
              message: "Un ou plusieurs produits sont introuvables ou indisponibles",
            });
            return;
          case "INSUFFICIENT_STOCK":
            response.status(409).json({
              message: "Stock insuffisant pour un ou plusieurs produits du panier",
            });
            return;
        }
      }

      next(error);
    }
  };

  getUserCart = async (
    request: Request,
    response: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      const authenticatedUserId = resolveAuthenticatedUserId(request);
      const sessionData = request as unknown as {
        user?: AuthenticatedSessionUser;
      };
      const authenticatedUserRole = sessionData.user?.role;

      if (!authenticatedUserId) {
        response.status(401).json({
          message: "Authentification requise",
        });
        return;
      }

      const requestedUserId =
        typeof request.params?.userId === "string"
          ? request.params.userId.trim()
          : "";

      if (!requestedUserId) {
        response.status(400).json({
          message: "L'identifiant utilisateur est requis",
        });
        return;
      }

      if (
        authenticatedUserId !== requestedUserId &&
        authenticatedUserRole !== "ADMIN"
      ) {
        response.status(403).json({
          message: "Accès interdit au panier de cet utilisateur",
        });
        return;
      }

      response.status(200).json({
        userId: requestedUserId,
        storage: "indexeddb",
        items: [],
      });
    } catch (error) {
      next(error);
    }
  };
}