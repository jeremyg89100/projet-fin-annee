import crypto from "node:crypto";
import { Prisma } from "../generated/prisma/client.js";
import { prisma } from "../lib/prisma.js";
import type { CreateOrderInput } from "../schemas/order.schema.js";
import {
  logProductPurchase,
  logPriceIncrease,
} from "../logs/publicLog.service.js";
import { computeNextPrice } from "../products/products.service.js";

const ORDERS_PAGE_SIZE = 10;

// On étend Error pour le lire dans le middleware prévu
export class OrderServiceError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = "OrderServiceError";
    this.status = status;
  }
}

// Fonction interne pour arrondir
function roundCurrency(amount: number): number {
  return Math.round(amount * 100) / 100;
}

// Notre classe
export class OrderService {
  private async restoreStock(
    tx: Prisma.TransactionClient,
    items: { productId: string | null; quantity: number }[],
  ) {
    for (const item of items) {
      if (!item.productId) continue;

      const product = await tx.product.findUnique({
        where: { id: item.productId },
        select: { purchasesCount: true },
      });

      if (!product) continue;

      await tx.product.update({
        where: { id: item.productId },
        data: {
          stockQuantity: {
            increment: item.quantity,
          },
          // Évite de passer en négatif si le decay du marché a déjà réduit purchasesCount
          purchasesCount: Math.max(0, product.purchasesCount - item.quantity),
        },
      });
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
  ): Promise<(() => void)[]> {
    const deferredLogs: (() => void)[] = [];

    for (const item of order.items) {
      // On prépare les logs d'achats pour les exécuter après le commit de la transaction
      deferredLogs.push(() => {
        void logProductPurchase({
          firstName: order.user.firstName,
          lastName: order.user.lastName,
          productName: item.productName,
          quantity: item.quantity,
        });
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
        deferredLogs.push(() => {
          void logPriceIncrease({
            productName: product.name,
            oldPrice: pricing.previousPrice,
            newPrice: pricing.currentPrice,
          });
        });
      }
    }

    return deferredLogs;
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
          deletedAt: true,
        },
      });

      if (!customer || customer.isBanned || customer.deletedAt !== null) {
        throw new OrderServiceError("USER_NOT_ELIGIBLE", 403);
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
        throw new OrderServiceError("PRODUCT_NOT_FOUND", 404);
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
          throw new OrderServiceError("PRODUCT_NOT_FOUND", 404);
        }

        // On vérifie que la quantité demandée soit disponible
        if (catalogProduct.stockQuantity < requestedItem.quantity) {
          throw new OrderServiceError(
            `INSUFFICIENT_STOCK_${catalogProduct.name.toUpperCase().replace(/\s+/g, "_")}`,
            409,
          );
        }

        // On récupère le prix unitaire
        const unitPriceAsNumber = Number(catalogProduct.currentPrice);

        // On fait le total du prix en fonction de la quantité demandée et son prix unitaire
        const lineTotal = roundCurrency(
          unitPriceAsNumber * requestedItem.quantity,
        );

        // On additionne au reste des sub des autres produits pour avoir un sub total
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
          throw new OrderServiceError("INVALID_OR_EXPIRED_DISCOUNT", 400);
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

      // On retire le stock de façon atomique (empêche un stock négatif si 2 achats arrivent en même temps)
      for (const requestedItem of requestedItems) {
        const stockUpdate = await tx.product.updateMany({
          where: {
            id: requestedItem.productId,
            isActive: true,
            stockQuantity: { gte: requestedItem.quantity },
          },
          data: {
            stockQuantity: {
              decrement: requestedItem.quantity,
            },
            purchasesCount: {
              increment: requestedItem.quantity,
            },
          },
        });

        if (stockUpdate.count === 0) {
          const catalogProduct = catalogProductsById.get(
            requestedItem.productId,
          )!;
          throw new OrderServiceError(
            `INSUFFICIENT_STOCK_${catalogProduct.name.toUpperCase().replace(/\s+/g, "_")}`,
            409,
          );
        }
      }

      // On génère l'orderNumber sur la base de la date actuelle et un identifiant aléatoire fiable
      const dateSegment = new Date()
        .toISOString()
        .slice(0, 10)
        .replace(/-/g, "");
      const randomEntropy = crypto.randomBytes(4).toString("hex").toUpperCase();
      const generatedOrderNumber = `ORD-${dateSegment}-${randomEntropy}`;

      // On a tout pour créer la commande donc la on envoie juste a tour de rôle nos valeurs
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
          // Comme on a plusieurs items dans une commande on les map pour les envoyer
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
    const sanitizedPage = Number.isFinite(page)
      ? Math.max(1, Math.floor(page))
      : 1;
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
      throw new OrderServiceError("ORDER_NOT_FOUND", 404);
    }

    return order;
  }

  async markOrderAsPaid(orderId: string, _paymentIntentId?: string | null) {
    const { updatedOrder, deferredLogs } = await prisma.$transaction(
      async (tx) => {
        const transitioned = await tx.order.updateMany({
          where: { id: orderId, status: "PENDING" },
          data: { status: "PAID" },
        });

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
          throw new OrderServiceError("ORDER_NOT_FOUND", 404);
        }

        if (transitioned.count === 0) {
          if (order.status === "PAID") {
            return { updatedOrder: order, deferredLogs: [] as (() => void)[] };
          }
          throw new OrderServiceError("ORDER_CANNOT_BE_PAID", 409);
        }

        const logsToRun = await this.applyDynamicPricingAndLogs(tx, order);

        return { updatedOrder: order, deferredLogs: logsToRun };
      },
    );

    for (const runLog of deferredLogs) {
      runLog();
    }

    return updatedOrder;
  }

  async markOrderAsCancelled(orderId: string, userId: string) {
    return await prisma.$transaction(async (tx) => {
      const transitioned = await tx.order.updateMany({
        where: { id: orderId, userId, status: "PENDING" },
        data: { status: "CANCELLED" },
      });

      const order = await tx.order.findFirst({
        where: { id: orderId, userId },
        include: { items: true },
      });

      if (!order) {
        throw new OrderServiceError("ORDER_NOT_FOUND", 404);
      }

      if (transitioned.count === 0) {
        if (order.status === "CANCELLED") {
          return order;
        }
        throw new OrderServiceError("ORDER_CANNOT_BE_CANCELLED", 409);
      }

      await this.restoreStock(tx, order.items);

      return order;
    });
  }

  async markOrderAsPaymentFailed(orderId: string) {
    return await prisma.$transaction(async (tx) => {
      const transitioned = await tx.order.updateMany({
        where: { id: orderId, status: "PENDING" },
        data: { status: "PAYMENT_FAILED" },
      });

      const order = await tx.order.findUnique({
        where: { id: orderId },
        include: { items: true },
      });

      if (!order) {
        throw new OrderServiceError("ORDER_NOT_FOUND", 404);
      }

      if (transitioned.count === 0) {
        if (order.status === "PAYMENT_FAILED") {
          return order;
        }
        throw new OrderServiceError("ORDER_CANNOT_BE_FAILED", 409);
      }

      await this.restoreStock(tx, order.items);

      return order;
    });
  }

  async refundOrder(orderId: string, restoreStock: boolean = true) {
    return await prisma.$transaction(async (tx) => {
      const transitioned = await tx.order.updateMany({
        where: { id: orderId, status: "PAID" },
        data: { status: "REFUNDED" },
      });

      const order = await tx.order.findUnique({
        where: { id: orderId },
        include: { items: true },
      });

      if (!order) {
        throw new OrderServiceError("ORDER_NOT_FOUND", 404);
      }

      if (transitioned.count === 0) {
        if (order.status === "REFUNDED") {
          return order;
        }
        throw new OrderServiceError("ORDER_CANNOT_BE_REFUNDED", 409);
      }

      // On conditionne la restitution du stock a l'existence de ce stock sinon ca n'a pas de sens
      if (restoreStock) {
        await this.restoreStock(tx, order.items);
      }

      return order;
    });
  }
}
