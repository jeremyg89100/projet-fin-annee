
import { prisma } from "../lib/prisma.js";

export interface ValidateCartItemInput {
  userId: string;
  productId: string;
  quantity: number;
  existingQuantity?: number;
}

export interface ValidatedCartItemResult {
  userId: string;
  productId: string;
  name: string;
  unitPrice: number;
  quantity: number;
  availableStock: number;
}

export interface CartLineItemInput {
  productId: string;
  quantity: number;
}

export interface CalculatedCartLineItem {
  productId: string;
  name: string;
  productType: string;
  unitPrice: number;
  quantity: number;
  subtotalExclTax: number;
  vatRate: number;
  vatAmount: number;
  totalInclTax: number;
  availableStock: number;
}

export interface CartTotalsResult {
  items: CalculatedCartLineItem[];
  totalQuantity: number;
  subtotalExclTax: number;
  totalVatAmount: number;
  totalInclTaxBeforeDiscount: number;
  appliedPromoCode: string | null;
  discountAmount: number;
  finalTotalInclTax: number;
}

function roundCurrencyAmount(amount: number): number {
  return Math.round(amount * 100) / 100;
}

function resolveVatRateByCategory(productType: string): number {
  switch (productType.toUpperCase()) {
    case "ALIMENTAIRE":
      return 0.2;
    case "EQUIPEMENT":
      return 0.055;
    case "AUTRE":
    default:
      return 0;
  }
}

function resolvePromoDiscountAmount(promoCode?: string): number {
  if (!promoCode) return 0;

  const normalizedPromoCode = promoCode.trim().toUpperCase();

  const promoDiscountRegistry: Record<string, number> = {
    SURVIE5: 5,
    COMPTOIR10: 10,
    ABRI20: 20,
  };

  return promoDiscountRegistry[normalizedPromoCode] ?? 0;
}

export function applyFixedDiscount(
  totalAmount: number,
  discountAmount: number,
): number {
  const sanitizedDiscount = Math.max(0, discountAmount);
  const discountedTotal = roundCurrencyAmount(
    totalAmount - sanitizedDiscount,
  );

  return Math.max(0, discountedTotal);
}

export class CartService {
  // Vérifie un article et son stock sans l'enregistrer.
  async validateCartItem({
    userId,
    productId,
    quantity,
    existingQuantity = 0,
  }: ValidateCartItemInput): Promise<ValidatedCartItemResult> {
    if (!Number.isInteger(quantity) || quantity <= 0) {
      throw new Error("INVALID_QUANTITY");
    }

    if (!Number.isInteger(existingQuantity) || existingQuantity < 0) {
      throw new Error("INVALID_EXISTING_QUANTITY");
    }

    const product = await prisma.product.findUnique({
      where: { id: productId },
      select: {
        id: true,
        name: true,
        currentPrice: true,
        stockQuantity: true,
        isActive: true,
      },
    });

    if (!product || !product.isActive) {
      throw new Error("PRODUCT_NOT_FOUND");
    }

    const requestedTotalQuantity = existingQuantity + quantity;

    if (requestedTotalQuantity > product.stockQuantity) {
      throw new Error("INSUFFICIENT_STOCK");
    }

    return {
      userId,
      productId: product.id,
      name: product.name,
      unitPrice: Number(product.currentPrice),
      quantity: requestedTotalQuantity,
      availableStock: product.stockQuantity,
    };
  }

  // Ajoute réellement un produit au panier enregistré en base.
  async addItemToCart(
    userId: string,
    productId: string,
    quantity: number,
  ) {
    if (!Number.isInteger(quantity) || quantity <= 0) {
      throw new Error("INVALID_QUANTITY");
    }

    await prisma.$transaction(async (transaction) => {
      const product = await transaction.product.findUnique({
        where: { id: productId },
        select: {
          id: true,
          stockQuantity: true,
          isActive: true,
        },
      });

      if (!product || !product.isActive) {
        throw new Error("PRODUCT_NOT_FOUND");
      }

      const cart = await transaction.cart.upsert({
        where: { userId },
        update: {},
        create: { userId },
      });

      const existingItem = await transaction.cartItem.findUnique({
        where: {
          cartId_productId: {
            cartId: cart.id,
            productId,
          },
        },
      });

      const existingQuantity = existingItem?.quantity ?? 0;
      const newQuantity = existingQuantity + quantity;

      if (newQuantity > product.stockQuantity) {
        throw new Error("INSUFFICIENT_STOCK");
      }

      await transaction.cartItem.upsert({
        where: {
          cartId_productId: {
            cartId: cart.id,
            productId,
          },
        },
        update: {
          quantity: newQuantity,
        },
        create: {
          cartId: cart.id,
          productId,
          quantity,
        },
      });
    });

    return this.getUserCart(userId);
  }

  // Récupère le panier enregistré pour un utilisateur.
  async getUserCart(userId: string) {
    const cart = await prisma.cart.upsert({
      where: { userId },
      update: {},
      create: { userId },
      include: {
        items: {
          include: {
            product: {
              select: {
                id: true,
                name: true,
                description: true,
                imageUrl: true,
                type: true,
                currentPrice: true,
                stockQuantity: true,
                isActive: true,
              },
            },
          },
        },
      },
    });

    return {
      userId,
      items: cart.items.map((item) => ({
        productId: item.product.id,
        nom: item.product.name,
        description: item.product.description,
        imageUrl: item.product.imageUrl,
        type: String(item.product.type),
        prix: Number(item.product.currentPrice),
        quantite: item.quantity,
        stock: item.product.stockQuantity,
        isActive: item.product.isActive,
      })),
    };
  }

  // Modifie la quantité d'un produit déjà présent.
  async updateCartItemQuantity(
    userId: string,
    productId: string,
    quantity: number,
  ) {
    if (!Number.isInteger(quantity) || quantity <= 0) {
      throw new Error("INVALID_QUANTITY");
    }

    await prisma.$transaction(async (transaction) => {
      const cart = await transaction.cart.findUnique({
        where: { userId },
      });

      if (!cart) {
        throw new Error("CART_NOT_FOUND");
      }

      const product = await transaction.product.findUnique({
        where: { id: productId },
        select: {
          id: true,
          stockQuantity: true,
          isActive: true,
        },
      });

      if (!product || !product.isActive) {
        throw new Error("PRODUCT_NOT_FOUND");
      }

      const existingItem = await transaction.cartItem.findUnique({
        where: {
          cartId_productId: {
            cartId: cart.id,
            productId,
          },
        },
      });

      if (!existingItem) {
        throw new Error("CART_ITEM_NOT_FOUND");
      }

      if (quantity > product.stockQuantity) {
        throw new Error("INSUFFICIENT_STOCK");
      }

      await transaction.cartItem.update({
        where: {
          cartId_productId: {
            cartId: cart.id,
            productId,
          },
        },
        data: { quantity },
      });
    });

    return this.getUserCart(userId);
  }

  // Retire un produit du panier.
  async removeCartItem(userId: string, productId: string) {
    const cart = await prisma.cart.findUnique({
      where: { userId },
    });

    if (!cart) {
      throw new Error("CART_NOT_FOUND");
    }

    const result = await prisma.cartItem.deleteMany({
      where: {
        cartId: cart.id,
        productId,
      },
    });

    if (result.count === 0) {
      throw new Error("CART_ITEM_NOT_FOUND");
    }

    return this.getUserCart(userId);
  }

  // Calcule les montants HT, la TVA et les promotions.
  async calculateCartTotals(
    cartLineItems: CartLineItemInput[],
    promoCode?: string,
  ): Promise<CartTotalsResult> {
    if (!Array.isArray(cartLineItems)) {
      throw new Error("INVALID_CART_ITEMS");
    }

    const aggregatedQuantitiesByProductId = new Map<string, number>();

    for (const cartLineItem of cartLineItems) {
      if (
        !cartLineItem.productId ||
        !Number.isInteger(cartLineItem.quantity) ||
        cartLineItem.quantity <= 0
      ) {
        throw new Error("INVALID_QUANTITY");
      }

      const previousQuantity =
        aggregatedQuantitiesByProductId.get(cartLineItem.productId) ?? 0;

      aggregatedQuantitiesByProductId.set(
        cartLineItem.productId,
        previousQuantity + cartLineItem.quantity,
      );
    }

    const requestedProductIds = Array.from(
      aggregatedQuantitiesByProductId.keys(),
    );

    if (requestedProductIds.length === 0) {
      const normalizedCode = promoCode?.trim()
        ? promoCode.trim().toUpperCase()
        : null;

      return {
        items: [],
        totalQuantity: 0,
        subtotalExclTax: 0,
        totalVatAmount: 0,
        totalInclTaxBeforeDiscount: 0,
        appliedPromoCode: normalizedCode,
        discountAmount: 0,
        finalTotalInclTax: 0,
      };
    }

    const catalogProducts = await prisma.product.findMany({
      where: {
        id: { in: requestedProductIds },
      },
      select: {
        id: true,
        name: true,
        type: true,
        currentPrice: true,
        stockQuantity: true,
        isActive: true,
      },
    });

    const catalogProductMap = new Map(
      catalogProducts.map((product) => [product.id, product]),
    );

    const calculatedLineItems: CalculatedCartLineItem[] = [];
    let totalQuantity = 0;
    let subtotalExclTax = 0;
    let totalVatAmount = 0;

    for (const [productId, aggregatedQuantity] of aggregatedQuantitiesByProductId) {
      const product = catalogProductMap.get(productId);

      if (!product || !product.isActive) {
        throw new Error("PRODUCT_NOT_FOUND");
      }

      if (aggregatedQuantity > product.stockQuantity) {
        throw new Error("INSUFFICIENT_STOCK");
      }

      const unitPrice = Number(product.currentPrice);

      const lineSubtotalExclTax = roundCurrencyAmount(
        unitPrice * aggregatedQuantity,
      );

      const vatRate = resolveVatRateByCategory(String(product.type));

      const lineVatAmount = roundCurrencyAmount(
        lineSubtotalExclTax * vatRate,
      );

      const lineTotalInclTax = roundCurrencyAmount(
        lineSubtotalExclTax + lineVatAmount,
      );

      totalQuantity += aggregatedQuantity;

      subtotalExclTax = roundCurrencyAmount(
        subtotalExclTax + lineSubtotalExclTax,
      );

      totalVatAmount = roundCurrencyAmount(
        totalVatAmount + lineVatAmount,
      );

      calculatedLineItems.push({
        productId: product.id,
        name: product.name,
        productType: String(product.type),
        unitPrice,
        quantity: aggregatedQuantity,
        subtotalExclTax: lineSubtotalExclTax,
        vatRate,
        vatAmount: lineVatAmount,
        totalInclTax: lineTotalInclTax,
        availableStock: product.stockQuantity,
      });
    }

    const totalInclTaxBeforeDiscount = roundCurrencyAmount(
      subtotalExclTax + totalVatAmount,
    );

    const requestedDiscountAmount = resolvePromoDiscountAmount(promoCode);

    const appliedDiscountAmount = roundCurrencyAmount(
      Math.min(
        totalInclTaxBeforeDiscount,
        Math.max(0, requestedDiscountAmount),
      ),
    );

    const finalTotalInclTax = applyFixedDiscount(
      totalInclTaxBeforeDiscount,
      appliedDiscountAmount,
    );

    const normalizedPromoCode = promoCode?.trim()
      ? promoCode.trim().toUpperCase()
      : null;

    return {
      items: calculatedLineItems,
      totalQuantity,
      subtotalExclTax,
      totalVatAmount,
      totalInclTaxBeforeDiscount,
      appliedPromoCode: normalizedPromoCode,
      discountAmount: appliedDiscountAmount,
      finalTotalInclTax,
    };
  }
}
