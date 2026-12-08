import { Prisma } from "../generated/prisma/client.js";
import { prisma } from "../lib/prisma.js";
import type { CreateOrderInput } from "../schemas/order.schema.js";
import {
  logProductPurchase,
  logPriceIncrease,
} from "../logs/publicLog.service.js";
import { computeNextPrice } from "../products/products.service.js";

const ORDERS_PAGE_SIZE = 10;

// Fonction interne pour arrondir
function roundCurrency(amount: number): number {
  return Math.round(amount * 100) / 100;
}

export class OrderService {
  private async restoreStock(
    tx: Prisma.TransactionClient,
    items: { productId: string | null; quantity: number }[],
  ) {
    for (const item of items) {
      if (item.productId) {
        await tx.product.update({
          where: { id: item.productId },
          data: {
            stockQuantity: {
              increment: item.quantity,
            },
            purchasesCount: {
              decrement: item.quantity,
            },
          },
        });
      }
    }
  }

  // On réutilise la fonction qui était dans le stripe service mais au bon endroit cette fois
  private async applyDynamicPricingAndLogs(
    tx: Prisma.TransactionClient,
    order: {
      items: {
        productId: string | null;
        productName: string;
        quantity: number;
      }[];
      user: { firstName: string; lastName: string };
    },
  ) {
    for (const item of order.items) {
      // On lance les logs d'achats
      void logProductPurchase({
        firstName: order.user.firstName,
        lastName: order.user.lastName,
        productName: item.productName,
        quantity: item.quantity,
      });

      if (!item.productId) continue;

      const product = await tx.product.findUnique({
        where: { id: item.productId },
      });

      if (!product) continue;

      // On initie le calcul du prix dynamique
      const pricing = computeNextPrice({
        basePrice: Number(product.basePrice),
        currentPrice: Number(product.currentPrice),
        viewsCount: product.viewsCount,
        purchasesCount: product.purchasesCount,
        stockQuantity: product.stockQuantity,
        referenceStock: product.referenceStock,
      });

      // On met a jour le cours du produit
      await tx.product.update({
        where: { id: product.id },
        data: {
          previousPrice: pricing.previousPrice,
          currentPrice: pricing.currentPrice,
          trend: pricing.trend,
        },
      });

      if (pricing.trend === "UP") {
        void logPriceIncrease({
          productName: product.name,
          oldPrice: pricing.previousPrice,
          newPrice: pricing.currentPrice,
        });
      }
    }
  }

  async createOrder(userId: string, input: CreateOrderInput) {
    const { items: requestedItems, discountCode: rawDiscountCode } = input;

    // Le $transaction permet un rollback de la db si l'opération ne va pas au bout
    return await prisma.$transaction(async (tx) => {
      const customer = await tx.user.findUnique({
        where: { id: userId },
        select: {
          firstName: true,
          lastName: true,
          email: true,
          isBanned: true,
        },
      });

      if (!customer || customer.isBanned) {
        throw new Error("USER_NOT_ELIGIBLE");
      }

      const customerFullName =
        `${customer.firstName} ${customer.lastName}`.trim();
      const customerEmail = customer.email;

      // On récupère les produits demandés avec l'id

      const requestedProductIds = requestedItems.map((item) => item.productId);

      const catalogProducts = await tx.product.findMany({
        where: {
          id: { in: requestedProductIds },
          isActive: true,
        },
        select: {
          id: true,
          name: true,
          currentPrice: true,
          stockQuantity: true,
        },
      });

      if (catalogProducts.length !== requestedProductIds.length) {
        throw new Error("PRODUCT_NOT_FOUND");
      }

      const catalogProductsById = new Map(
        catalogProducts.map((catalogProduct) => [
          catalogProduct.id,
          catalogProduct,
        ]),
      );

      let calculatedSubtotalAmount = 0;

      for (const requestedItem of requestedItems) {
        const catalogProduct = catalogProductsById.get(requestedItem.productId);

        if (!catalogProduct) {
          throw new Error("PRODUCT_NOT_FOUND");
        }

        // On vérifie que la quantité demandé soit disponible
        if (catalogProduct.stockQuantity < requestedItem.quantity) {
          throw new Error(
            `INSUFFICIENT_STOCK_${catalogProduct.name.toUpperCase().replace(/\s+/g, "_")}`,
          );
        }

        // On récupère le prix unitaire
        const unitPriceAsNumber = Number(catalogProduct.currentPrice);

        // On fait le total du prix en fonction de la quantité demandé et son prix unitaire
        const lineTotal = roundCurrency(
          unitPriceAsNumber * requestedItem.quantity,
        );

        // On additionne au reste des sub des autres produit pour avoir un sub total
        calculatedSubtotalAmount = roundCurrency(
          calculatedSubtotalAmount + lineTotal,
        );
      }

      let appliedDiscountId: string | null = null;
      let appliedDiscountCode: string | null = null;
      let calculatedDiscountAmount = 0;

      // On vérifie la présence d'un code de réduction
      if (rawDiscountCode) {
        const normalizedCode = rawDiscountCode.trim().toUpperCase();
        const currentDate = new Date();

        const discountRecord = await tx.discount.findUnique({
          where: { code: normalizedCode },
        });

        // Le code promo doit exister, être actif, et respecter la fenêtre temporelle
        const isDiscountValid =
          discountRecord &&
          discountRecord.isActive &&
          (!discountRecord.startsAt ||
            currentDate >= discountRecord.startsAt) &&
          (!discountRecord.expiresAt ||
            currentDate <= discountRecord.expiresAt);

        if (!isDiscountValid) {
          throw new Error("INVALID_OR_EXPIRED_DISCOUNT");
        }

        appliedDiscountId = discountRecord.id;
        appliedDiscountCode = discountRecord.code;

        const discountValueAsNumber = Number(discountRecord.amount);

        // Si c'est un pourcentage ou un montant fixe le calcul change donc on vérifie comme c'est un ENUM ca peut que être l'un ou l'autre
        if (discountRecord.type === "PERCENTAGE") {
          calculatedDiscountAmount = roundCurrency(
            (calculatedSubtotalAmount * discountValueAsNumber) / 100,
          );
        } else if (discountRecord.type === "FIXED_AMOUNT") {
          calculatedDiscountAmount = roundCurrency(discountValueAsNumber);
        }

        // On vérifie que la réduction ne soit pas au dessus du prix total sinon on a un problème
        calculatedDiscountAmount = Math.min(
          calculatedSubtotalAmount,
          Math.max(0, calculatedDiscountAmount),
        );
      }

      // Prix total après les remises appliquées
      const calculatedFinalTotalAmount = roundCurrency(
        calculatedSubtotalAmount - calculatedDiscountAmount,
      );

      // On retire le stock direct en db et on ajoute au compteur de l'order
      for (const requestedItem of requestedItems) {
        await tx.product.update({
          where: { id: requestedItem.productId },
          data: {
            stockQuantity: {
              decrement: requestedItem.quantity,
            },
            purchasesCount: {
              increment: requestedItem.quantity,
            },
          },
        });
      }

      // On génère l'orderNumber sur la base de la date actuelle et un string unique
      const dateSegment = new Date()
        .toISOString()
        .slice(0, 10)
        .replace(/-/g, "");
      const randomEntropy = Math.random()
        .toString(36)
        .substring(2, 6)
        .toUpperCase();
      const generatedOrderNumber = `ORD-${dateSegment}-${randomEntropy}`;

      // On a tout pour créer la commande donc la on envoit juste a tour de rôle nos valeurs
      const createdOrder = await tx.order.create({
        data: {
          orderNumber: generatedOrderNumber,
          userId,
          customerName: customerFullName,
          customerEmail,
          subtotalAmount: calculatedSubtotalAmount,
          discountAmount: calculatedDiscountAmount,
          totalAmount: calculatedFinalTotalAmount,
          currency: "EUR",
          status: "PENDING",
          discountId: appliedDiscountId,
          discountCode: appliedDiscountCode,
          // Comme on a plusieurs items dans une commande on les map pour les envoyés
          items: {
            create: requestedItems.map((requestedItem) => {
              const catalogProduct = catalogProductsById.get(
                requestedItem.productId,
              )!;

              return {
                productId: catalogProduct.id,
                productName: catalogProduct.name,
                unitPrice: catalogProduct.currentPrice,
                quantity: requestedItem.quantity,
              };
            }),
          },
        },
        include: {
          items: true,
        },
      });

      return createdOrder;
    });
  }

  async getUserOrders(userId: string, page: number = 1) {
    // Petite vérification de sécurité car si sur page 0 on serait en négatif sinon
    const sanitizedPage = Math.max(1, page);
    const skip = (sanitizedPage - 1) * ORDERS_PAGE_SIZE;

    return await prisma.order.findMany({
      where: { userId },
      skip,
      take: ORDERS_PAGE_SIZE,
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        orderNumber: true,
        status: true,
        subtotalAmount: true,
        discountAmount: true,
        totalAmount: true,
        currency: true,
        createdAt: true,
        _count: {
          select: { items: true },
        },
      },
    });
  }

  async getOrderDetails(userId: string, orderId: string) {
    const order = await prisma.order.findFirst({
      where: { id: orderId, userId },
      include: { items: true },
    });

    if (!order) {
      throw new Error("ORDER_NOT_FOUND");
    }

    return order;
  }

  // On passe mark order as paid en atomique car elle va faire plusieurs actions différentes dans le db donc sécurité soit tout passe soit rien
  async markOrderAsPaid(orderId: string, paymentIntentId?: string | null) {
    return await prisma.$transaction(async (tx) => {
      // Pour la suite on va avoir besoin des produits dans la commande et de l'utilisateur
      const order = await tx.order.findUnique({
        where: { id: orderId },
        include: {
          items: true,
          user: {
            select: { firstName: true, lastName: true },
          },
        },
      });

      if (!order) {
        throw new Error("ORDER_NOT_FOUND");
      }

      if (order.status === "PAID") {
        return order;
      }

      if (order.status !== "PENDING") {
        throw new Error("ORDER_CANNOT_BE_PAID");
      }

      await this.applyDynamicPricingAndLogs(tx, order);

      return await tx.order.update({
        where: { id: orderId },
        data: {
          status: "PAID",
          // Nécessaire pour pouvoir rembourser plus tard via Stripe
          ...(paymentIntentId ? { stripePaymentIntentId: paymentIntentId } : {}),
        },
      });
    });
  }

  async markOrderAsCancelled(orderId: string, userId: string) {
    return await prisma.$transaction(async (tx) => {
      const order = await tx.order.findFirst({
        where: { id: orderId, userId: userId },
        include: { items: true },
      });

      if (!order) {
        throw new Error("ORDER_NOT_FOUND");
      }

      if (order.status === "CANCELLED") {
        return order;
      }

      if (order.status !== "PENDING") {
        throw new Error("ORDER_CANNOT_BE_CANCELLED");
      }

      await this.restoreStock(tx, order.items);

      return await tx.order.update({
        where: { id: orderId },
        data: { status: "CANCELLED" },
      });
    });
  }

  async markOrderAsPaymentFailed(orderId: string) {
    return await prisma.$transaction(async (tx) => {
      const order = await tx.order.findUnique({
        where: { id: orderId },
        include: { items: true },
      });

      if (!order) {
        throw new Error("ORDER_NOT_FOUND");
      }

      if (order.status === "PAYMENT_FAILED") {
        return order;
      }

      if (order.status !== "PENDING") {
        throw new Error("ORDER_CANNOT_BE_FAILED");
      }

      await this.restoreStock(tx, order.items);

      return await tx.order.update({
        where: { id: orderId },
        data: { status: "PAYMENT_FAILED" },
      });
    });
  }

  async refundOrder(orderId: string, restoreStock: boolean = true) {
    return await prisma.$transaction(async (tx) => {
      const order = await tx.order.findUnique({
        where: { id: orderId },
        include: { items: true },
      });

      if (!order) {
        throw new Error("ORDER_NOT_FOUND");
      }

      if (order.status === "REFUNDED") {
        return order;
      }

      if (order.status !== "PAID") {
        throw new Error("ORDER_CANNOT_BE_REFUNDED");
      }

      // On conditionne la restitution du stock a l'existence de ce stock sinon ca n'a pas de sens
      if (restoreStock) {
        await this.restoreStock(tx, order.items);
      }

      // `status: "PAID"` dans le where = garde anti double-clic : si une autre requête a déjà
      // remboursé la commande, cette mise à jour échoue (P2025) et la transaction entière,
      // stock inclus, est annulée. Le stock n'est donc jamais rendu deux fois.
      return await tx.order.update({
        where: { id: orderId, status: "PAID" },
        data: { status: "REFUNDED" },
      });
    });
  }
}
