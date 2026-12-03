import { prisma } from "../lib/prisma.js";

export interface ValidateCartItemParams {
  userId: string;
  productId: string;
  quantity: number;
  currentCartQuantity?: number;
}

export interface ValidatedCartProduct {
  userId: string;
  productId: string;
  name: string;
  price: number;
  quantity: number;
  availableStock: number;
}

export class CartService {
  async validateItemCart({
    userId,
    productId,
    quantity,
    currentCartQuantity = 0,
  }: ValidateCartItemParams): Promise<ValidatedCartProduct> {
    if (!Number.isInteger(quantity) || quantity <= 0) {
      throw new Error("INVALID_QUANTITY");
    }

    if (!Number.isInteger(currentCartQuantity) || currentCartQuantity < 0) {
      throw new Error("INVALID_CURRENT_QUANTITY");
    }

    const catalogProduct = await prisma.product.findUnique({
      where: { id: productId },
      select: {
        id: true,
        name: true,
        currentPrice: true,
        stockQuantity: true,
        isActive: true,
      },
    });

    if (!catalogProduct || !catalogProduct.isActive) {
      throw new Error("PRODUCT_NOT_FOUND");
    }

    const requestedTotalQuantity = currentCartQuantity + quantity;

    if (requestedTotalQuantity > catalogProduct.stockQuantity) {
      throw new Error("INSUFFICIENT_STOCK");
    }

    return {
      userId,
      productId: catalogProduct.id,
      name: catalogProduct.name,
      price: Number(catalogProduct.currentPrice),
      quantity: requestedTotalQuantity,
      availableStock: catalogProduct.stockQuantity,
    };
  }
}