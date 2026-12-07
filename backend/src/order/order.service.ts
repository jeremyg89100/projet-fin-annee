import { prisma } from "../lib/prisma.js";
import type { CreateOrderInput } from "../schemas/order.schema.js";

const ORDERS_PAGE_SIZE = 10;

// Fonction interne pour arrondir
function roundCurrency(amount: number): number {
  return Math.round(amount * 100) / 100;
}

export class OrderService {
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

  async markOrderAsPaid(orderId: string) {
    const order = await prisma.order.findUnique({
      where: { id: orderId },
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

    return await prisma.order.update({
      where: { id: orderId },
      data: { status: "PAID" },
    });
  }

  async markOrderAsCancelled(orderId: string, userId: string) {
    return await prisma.$transaction(async (tx) => {
      const order = await tx.order.findUnique({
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

      for (const item of order.items) {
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

      return await tx.order.update({
        where: { id: orderId },
        data: { status: "CANCELLED" },
      });
    });
  }

  async markOrderAsPaymentFailed(orderId: string) {
    return await prisma.$transaction(async (tx) => {
      const order = await prisma.order.findUnique({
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

      for (const item of order.items) {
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

      return await tx.order.update({
        where: { id: orderId },
        data: { status: "PAYMENT_FAILED" },
      });
    });
  }

  /**
   * Rembourse une commande préalablement payée et gère la restitution optionnelle du stock.
   */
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
        for (const item of order.items) {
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

      return await tx.order.update({
        where: { id: orderId },
        data: { status: "REFUNDED" },
      });
    });
  }
}
