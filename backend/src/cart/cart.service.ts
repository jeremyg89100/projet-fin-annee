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
  if (!promoCode) {
    return 0;
  }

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
  const discountedTotal = roundCurrencyAmount(totalAmount - sanitizedDiscount);

  return Math.max(0, discountedTotal);
}

export class CartService {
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

    const requestedTotalQuantity = existingQuantity + quantity;

    if (requestedTotalQuantity > catalogProduct.stockQuantity) {
      throw new Error("INSUFFICIENT_STOCK");
    }

    return {
      userId,
      productId: catalogProduct.id,
      name: catalogProduct.name,
      unitPrice: Number(catalogProduct.currentPrice),
      quantity: requestedTotalQuantity,
      availableStock: catalogProduct.stockQuantity,
    };
  }

  // Calcule les montants HT, la TVA selon le type de produit et le total final après soustraction d'un code promo
  async calculateCartTotals(
    cartLineItems: CartLineItemInput[],
    promoCode?: string,
  ): Promise<CartTotalsResult> {
    // Vérifie que l'entrée est bien un tableau de lignes de panier
    if (!Array.isArray(cartLineItems)) {
      throw new Error("INVALID_CART_ITEMS");
    }

    // Regroupe les quantités par productId pour éviter les doublons et cumuler les quantités d'un même produit
    const aggregatedQuantitiesByProductId = new Map<string, number>();

    for (const cartLineItem of cartLineItems) {
      // Valide l'identifiant produit et exige une quantité entière strictement positive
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

    // Extrait la liste unique des IDs produits à charger depuis la base
    const requestedProductIds = Array.from(
      aggregatedQuantitiesByProductId.keys(),
    );

    // Retourne immédiatement un panier vide (avec éventuel code promo normalisé) s'il n'y a aucun article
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

    // Charge tous les produits concernés en une seule requête Prisma (source de vérité pour prix, type et stock)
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

    // Indexe les produits par id pour un accès en temps constant O(1) lors du calcul des lignes
    const catalogProductMap = new Map(
      catalogProducts.map((productItem) => [productItem.id, productItem]),
    );

    const calculatedLineItems: CalculatedCartLineItem[] = [];
    let totalQuantity = 0;
    let subtotalExclTax = 0;
    let totalVatAmount = 0;

    // Calcule chaque ligne et cumule les totaux globaux du panier
    for (const [productId, aggregatedQuantity] of aggregatedQuantitiesByProductId) {
      const catalogProduct = catalogProductMap.get(productId);

      // Rejette si le produit n'existe pas en base ou s'il est désactivé
      if (!catalogProduct || !catalogProduct.isActive) {
        throw new Error("PRODUCT_NOT_FOUND");
      }

      // Rejette si la quantité cumulée demandée dépasse le stock disponible
      if (aggregatedQuantity > catalogProduct.stockQuantity) {
        throw new Error("INSUFFICIENT_STOCK");
      }

      // Calcule le sous-total HT, la TVA selon le type (ALIMENTAIRE 20%, EQUIPEMENT 5.5%, AUTRE 0%) et le TTC de la ligne
      const unitPrice = Number(catalogProduct.currentPrice);
      const lineSubtotalExclTax = roundCurrencyAmount(
        unitPrice * aggregatedQuantity,
      );
      const vatRate = resolveVatRateByCategory(String(catalogProduct.type));
      const lineVatAmount = roundCurrencyAmount(lineSubtotalExclTax * vatRate);
      const lineTotalInclTax = roundCurrencyAmount(
        lineSubtotalExclTax + lineVatAmount,
      );

      // Met à jour les compteurs et totaux globaux
      totalQuantity += aggregatedQuantity;
      subtotalExclTax = roundCurrencyAmount(
        subtotalExclTax + lineSubtotalExclTax,
      );
      totalVatAmount = roundCurrencyAmount(totalVatAmount + lineVatAmount);

      calculatedLineItems.push({
        productId: catalogProduct.id,
        name: catalogProduct.name,
        productType: String(catalogProduct.type),
        unitPrice,
        quantity: aggregatedQuantity,
        subtotalExclTax: lineSubtotalExclTax,
        vatRate,
        vatAmount: lineVatAmount,
        totalInclTax: lineTotalInclTax,
        availableStock: catalogProduct.stockQuantity,
      });
    }

    // Calcule le total TTC avant remise, puis applique la réduction soustractive liée au code promo (planchée à 0)
    const totalInclTaxBeforeDiscount = roundCurrencyAmount(
      subtotalExclTax + totalVatAmount,
    );
    const requestedDiscountAmount = resolvePromoDiscountAmount(promoCode);
    const appliedDiscountAmount = roundCurrencyAmount(
      Math.min(totalInclTaxBeforeDiscount, Math.max(0, requestedDiscountAmount)),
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