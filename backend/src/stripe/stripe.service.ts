import Stripe from "stripe";
import { prisma } from "../lib/prisma.js";
import { OrderService } from "../order/order.service.js";

const orderService = new OrderService();
let cachedStripeClient: Stripe | null = null;

function getStripeClient(): Stripe {
  if (cachedStripeClient) {
    return cachedStripeClient;
  }

  const secretKey = process.env.STRIPE_SECRET_KEY?.trim();
  if (!secretKey) {
    throw new StripeServiceError(
      "Le paiement Stripe n'est pas configuré sur le serveur.",
      503,
    );
  }

  cachedStripeClient = new Stripe(secretKey);
  return cachedStripeClient;
}

function toCents(amount: unknown): number {
  return Math.round(Number(amount) * 100);
}

function resolveFrontendUrl(requestOrigin?: string): string {
  const defaultUrl = (
    process.env.FRONTEND_URL ?? "http://127.0.0.1:5173"
  ).replace(/\/$/, "");

  if (!requestOrigin) {
    return defaultUrl;
  }

  const normalized = requestOrigin.replace(/\/$/, "");
  const allowedOrigins = new Set([
    defaultUrl,
    "http://localhost:5173",
    "http://127.0.0.1:5173",
  ]);

  return allowedOrigins.has(normalized) ? normalized : defaultUrl;
}

export class StripeServiceError extends Error {
  statusCode: number;

  constructor(message: string, statusCode: number) {
    super(message);
    this.statusCode = statusCode;
  }
}

export async function createCheckoutSessionForOrder(
  orderId: string,
  requestOrigin?: string,
) {
  const order = await prisma.order.findUnique({
    where: { id: orderId },
    include: { items: true },
  });

  if (!order) {
    throw new StripeServiceError("Commande introuvable.", 404);
  }

  if (order.status !== "PENDING") {
    throw new StripeServiceError(
      `Cette commande ne peut plus être payée (statut actuel : ${order.status}).`,
      409,
    );
  }

  if (order.items.length === 0) {
    throw new StripeServiceError("La commande ne contient aucun article.", 400);
  }

  if (toCents(order.totalAmount) < 50) {
    throw new StripeServiceError(
      "Le montant minimum pour un paiement est de 0,50 €.",
      400,
    );
  }

  const stripe = getStripeClient();
  const frontendUrl = resolveFrontendUrl(requestOrigin);
  const currency = order.currency.toLowerCase();
  const hasDiscount = Number(order.discountAmount) > 0;

  const lineItems: Stripe.Checkout.SessionCreateParams.LineItem[] = hasDiscount
    ? [
        {
          price_data: {
            currency,
            unit_amount: toCents(order.totalAmount),
            product_data: {
              name: `Commande ${order.orderNumber} (remise incluse)`,
            },
          },
          quantity: 1,
        },
      ]
    : order.items.map((item) => ({
        price_data: {
          currency,
          unit_amount: toCents(item.unitPrice),
          product_data: {
            name: item.productName,
          },
        },
        quantity: item.quantity,
      }));

  const session = await stripe.checkout.sessions.create({
    mode: "payment",
    customer_email: order.customerEmail,
    client_reference_id: order.id,
    metadata: {
      orderId: order.id,
      orderNumber: order.orderNumber,
    },
    payment_intent_data: {
      metadata: {
        orderId: order.id,
        orderNumber: order.orderNumber,
      },
    },
    line_items: lineItems,
    success_url: `${frontendUrl}/checkout/success?session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${frontendUrl}/checkout/cancel?order_id=${order.id}`,
  });

  if (!session.url) {
    throw new StripeServiceError(
      "Stripe n'a pas renvoyé d'URL de paiement",
      502,
    );
  }

  return {
    sessionId: session.id,
    url: session.url,
  };
}

export async function verifyCheckoutSession(params: {
  sessionId: string;
  requesterUserId: string;
  requesterRole: string;
}) {
  const stripe = getStripeClient();

  let session: Stripe.Checkout.Session;
  try {
    session = await stripe.checkout.sessions.retrieve(params.sessionId);
  } catch {
    throw new StripeServiceError("Session de paiement introuvable.", 404);
  }

  const orderId = session.metadata?.orderId ?? session.client_reference_id;
  if (!orderId) {
    throw new StripeServiceError(
      "Aucune commande associée à cette session de paiement.",
      404,
    );
  }

  const existingOrder = await prisma.order.findUnique({
    where: { id: orderId },
    include: { items: true },
  });

  if (!existingOrder) {
    throw new StripeServiceError("Commande introuvable.", 404);
  }

  if (
    existingOrder.userId !== params.requesterUserId &&
    params.requesterRole !== "ADMIN"
  ) {
    throw new StripeServiceError(
      "Vous n'avez pas accès à cette commande.",
      403,
    );
  }

  if (session.payment_status === "paid" && existingOrder.status === "PENDING") {
    await orderService.markOrderAsPaid(existingOrder.id);
  }

  const updatedOrder = await orderService.getOrderDetails(
    existingOrder.userId,
    existingOrder.id,
  );

  return {
    paymentStatus: session.payment_status,
    order: {
      id: updatedOrder.id,
      userId: updatedOrder.userId,
      orderNumber: updatedOrder.orderNumber,
      status: updatedOrder.status,
      subtotalAmount: Number(updatedOrder.subtotalAmount),
      discountAmount: Number(updatedOrder.discountAmount),
      totalAmount: Number(updatedOrder.totalAmount),
      discountCode: updatedOrder.discountCode,
      currency: updatedOrder.currency,
      createdAt: updatedOrder.createdAt,
      items: updatedOrder.items.map((item) => ({
        id: item.id,
        productId: item.productId,
        productName: item.productName,
        quantity: item.quantity,
        unitPrice: Number(item.unitPrice),
      })),
    },
  };
}

export async function cancelPendingOrder(params: {
  orderId: string;
  requesterUserId: string;
  requesterRole: string;
}) {
  const order = await prisma.order.findUnique({
    where: { id: params.orderId },
    select: { id: true, userId: true, status: true, orderNumber: true },
  });

  if (!order) {
    throw new StripeServiceError("Commande introuvable.", 404);
  }

  if (
    order.userId !== params.requesterUserId &&
    params.requesterRole !== "ADMIN"
  ) {
    throw new StripeServiceError(
      "Vous n'avez pas accès à cette commande.",
      403,
    );
  }

  if (order.status === "PENDING") {
    const cancelledOrder = await orderService.markOrderAsCancelled(
      order.id,
      order.userId,
    );
    return {
      orderId: cancelledOrder.id,
      orderNumber: cancelledOrder.orderNumber,
      status: cancelledOrder.status,
    };
  }

  return {
    orderId: order.id,
    orderNumber: order.orderNumber,
    status: order.status,
  };
}

export async function handleStripeWebhook(rawBody: Buffer, signature: string) {
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET?.trim();
  if (!webhookSecret) {
    throw new StripeServiceError(
      "STRIPE_WEBHOOK_SECRET manquante dans le .env",
      500,
    );
  }

  const stripe = getStripeClient();

  let event: Stripe.Event;
  try {
    event = stripe.webhooks.constructEvent(rawBody, signature, webhookSecret);
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Signature Invalide";
    throw new StripeServiceError(
      `Signature webhook invalide : ${message}`,
      400,
    );
  }

  switch (event.type) {
    case "checkout.session.completed": {
      const session = event.data.object as Stripe.Checkout.Session;
      const orderId = session.metadata?.orderId ?? session.client_reference_id;
      if (orderId) {
        await orderService.markOrderAsPaid(orderId);
      }
      break;
    }

    case "checkout.session.expired": {
      const session = event.data.object as Stripe.Checkout.Session;
      const orderId = session.metadata?.orderId ?? session.client_reference_id;
      if (orderId) {
        const order = await prisma.order.findUnique({
          where: { id: orderId },
          select: { id: true, userId: true },
        });
        if (order) {
          await orderService.markOrderAsCancelled(order.id, order.userId);
        }
      }
      break;
    }

    case "payment_intent.payment_failed": {
      const intent = event.data.object as Stripe.PaymentIntent;
      const orderId = intent.metadata?.orderId;
      if (orderId) {
        await orderService.markOrderAsPaymentFailed(orderId);
      }
      break;
    }

    default:
      break;
  }

  return { received: true, eventType: event.type };
}

/* ==========================================================================
   CODE EN ATTENTE DE REFACTORISATION (computeNextPrice & logs publics)
   À intégrer ultérieurement dans OrderService.markOrderAsPaid ou via Event Listener.
   ==========================================================================

   import {
  logProductPurchase,
  logPriceIncrease,
} from "../logs/publicLog.service.js";
import { computeNextPrice } from "../products/products.service.js";
import { Prisma } from "../generated/prisma/client.js";


async function applyDynamicPricingAndLogs(orderId: string): Promise<void> {
  const paidOrder = await prisma.order.findUnique({
    where: { id: orderId },
    include: {
      items: true,
      user: { select: { firstName: true, lastName: true } },
    },
  });

  if (!paidOrder) return;

  for (const item of paidOrder.items) {
    void logProductPurchase({
      firstName: paidOrder.user.firstName,
      lastName: paidOrder.user.lastName,
      productName: item.productName,
      quantity: item.quantity,
    });

    if (!item.productId) continue;

    const product = await prisma.product.findUnique({
      where: { id: item.productId },
    });

    if (!product) continue;

    // Attention : le stock a déjà été décrémenté par OrderService à la création.
    // nextPurchases est également déjà incrémenté si géré à la commande.
    const pricing = computeNextPrice({
      basePrice: Number(product.basePrice),
      currentPrice: Number(product.currentPrice),
      viewsCount: product.viewsCount,
      purchasesCount: product.purchasesCount,
      stockQuantity: product.stockQuantity,
      referenceStock: product.referenceStock,
    });

    await prisma.product.update({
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

  private async applyDynamicPricingAndLogs(
    tx: Parameters<Parameters<typeof prisma.$transaction>[0]>[0],
    order: {
      items: { productId: string | null; productName: string; quantity: number }[];
      user: { firstName: string; lastName: string };
    },
  ) {
    for (const item of order.items) {
      // 1. Log public d'achat (non bloquant)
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

      // 2. Calcul du prix dynamique basé sur l'état déjà décrémenté/incrémenté en BDD
      const pricing = computeNextPrice({
        basePrice: Number(product.basePrice),
        currentPrice: Number(product.currentPrice),
        viewsCount: product.viewsCount,
        purchasesCount: product.purchasesCount,
        stockQuantity: product.stockQuantity,
        referenceStock: product.referenceStock,
      });

      // 3. Mise à jour des cours du produit
      await tx.product.update({
        where: { id: product.id },
        data: {
          previousPrice: pricing.previousPrice,
          currentPrice: pricing.currentPrice,
          trend: pricing.trend,
        },
      });

      // 4. Log public si le prix augmente
      if (pricing.trend === "UP") {
        void logPriceIncrease({
          productName: product.name,
          oldPrice: pricing.previousPrice,
          newPrice: pricing.currentPrice,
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
========================================================================== */
