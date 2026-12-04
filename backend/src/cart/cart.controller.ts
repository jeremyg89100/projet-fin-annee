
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

  if (typeof resolvedUserId === "string" && resolvedUserId.trim()) {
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

    return {
      productId:
        typeof itemRecord?.productId === "string"
          ? itemRecord.productId.trim()
          : "",
      quantity: Number(itemRecord?.quantity),
    };
  });
}

function sendCartError(error: unknown, response: Response, next: NextFunction) {
  if (error instanceof Error) {
    switch (error.message) {
      case "INVALID_QUANTITY":
      case "INVALID_EXISTING_QUANTITY":
      case "INVALID_CART_ITEMS":
        response.status(400).json({
          message: "La quantité ou les données du panier sont invalides",
        });
        return;

      case "PRODUCT_NOT_FOUND":
        response.status(404).json({
          message: "Produit introuvable ou indisponible",
        });
        return;

      case "INSUFFICIENT_STOCK":
        response.status(409).json({
          message: "Stock insuffisant pour cette quantité",
        });
        return;

      case "CART_NOT_FOUND":
      case "CART_ITEM_NOT_FOUND":
        response.status(404).json({
          message: "Article ou panier introuvable",
        });
        return;
    }
  }

  next(error);
}

export class CartController {
  private readonly cartService: CartService;

  constructor(cartService = new CartService()) {
    this.cartService = cartService;
  }

  // Ajoute un article au panier enregistré.
  addItem = async (
    request: Request,
    response: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      const userId = resolveAuthenticatedUserId(request);

      if (!userId) {
        response.status(401).json({ message: "Authentification requise" });
        return;
      }

      const productId =
        typeof request.body?.productId === "string"
          ? request.body.productId.trim()
          : "";

      const quantity = Number(request.body?.quantity);

      if (!productId) {
        response.status(400).json({
          message: "L'identifiant du produit est requis",
        });
        return;
      }

      const cart = await this.cartService.addItemToCart(
        userId,
        productId,
        quantity,
      );

      response.status(200).json({ cart });
    } catch (error) {
      sendCartError(error, response, next);
    }
  };

  // Récupère le panier de l'utilisateur connecté.
  getMyCart = async (
    request: Request,
    response: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      const userId = resolveAuthenticatedUserId(request);

      if (!userId) {
        response.status(401).json({ message: "Authentification requise" });
        return;
      }

      const cart = await this.cartService.getUserCart(userId);

      response.status(200).json({ cart });
    } catch (error) {
      next(error);
    }
  };

  // Modifie la quantité d'un article.
  updateItem = async (
    request: Request,
    response: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      const userId = resolveAuthenticatedUserId(request);

      if (!userId) {
        response.status(401).json({ message: "Authentification requise" });
        return;
      }

      const productId =
        typeof request.params.productId === "string"
          ? request.params.productId.trim()
          : "";

      const quantity = Number(request.body?.quantity);

      if (!productId) {
        response.status(400).json({
          message: "L'identifiant du produit est requis",
        });
        return;
      }

      const cart = await this.cartService.updateCartItemQuantity(
        userId,
        productId,
        quantity,
      );

      response.status(200).json({ cart });
    } catch (error) {
      sendCartError(error, response, next);
    }
  };

  // Supprime un article du panier.
  removeItem = async (
    request: Request,
    response: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      const userId = resolveAuthenticatedUserId(request);

      if (!userId) {
        response.status(401).json({ message: "Authentification requise" });
        return;
      }

      const productId =
        typeof request.params.productId === "string"
          ? request.params.productId.trim()
          : "";

      if (!productId) {
        response.status(400).json({
          message: "L'identifiant du produit est requis",
        });
        return;
      }

      const cart = await this.cartService.removeCartItem(userId, productId);

      response.status(200).json({ cart });
    } catch (error) {
      sendCartError(error, response, next);
    }
  };

  // Calcule les totaux du panier.
  calculateCart = async (
    request: Request,
    response: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      const userId = resolveAuthenticatedUserId(request);

      if (!userId) {
        response.status(401).json({ message: "Authentification requise" });
        return;
      }

      const items = parseCartLineItemsInput(request.body?.items);

      if (!items) {
        response.status(400).json({
          message: "La liste des articles du panier est invalide",
        });
        return;
      }

      const promoCode =
        typeof request.body?.promoCode === "string"
          ? request.body.promoCode
          : undefined;

      const cart = await this.cartService.calculateCartTotals(
        items,
        promoCode,
      );

      response.status(200).json({ cart });
    } catch (error) {
      sendCartError(error, response, next);
    }
  };

  // Vérification d'un article sans l'ajouter.
  validateItem = async (
    request: Request,
    response: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      const userId = resolveAuthenticatedUserId(request);

      if (!userId) {
        response.status(401).json({ message: "Authentification requise" });
        return;
      }

      const productId =
        typeof request.body?.productId === "string"
          ? request.body.productId.trim()
          : "";

      const quantity = Number(request.body?.quantity);
      const existingQuantity =
        request.body?.currentCartQuantity !== undefined
          ? Number(request.body.currentCartQuantity)
          : 0;

      if (!productId) {
        response.status(400).json({
          message: "L'identifiant du produit est requis",
        });
        return;
      }

      const item = await this.cartService.validateCartItem({
        userId,
        productId,
        quantity,
        existingQuantity,
      });

      response.status(200).json({ item });
    } catch (error) {
      sendCartError(error, response, next);
    }
  };
}
