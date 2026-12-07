import Stripe from "stripe";
import { prisma } from "../lib/prisma.js";
import {
  logProductPurchase,
  logPriceIncrease,
} from "../logs/publicLog.service.js";
import { computeNextPrice } from "../products/products.service.js";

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

export interface CartCheckoutItemInput {
  productId: string;
  quantity: number;
}

async function finalizePaidOrder(orderId: string): Promise<void> {
  const transition = await prisma.order.updateMany({
    where: { id: orderId, status: "PENDING" },
    data: { status: "PAID" },
  });

  if (transition.count === 0) {
    return;
  }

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

    const nextStock = Math.max(0, product.stockQuantity - item.quantity);
    const nextPurchases = product.purchasesCount + item.quantity;
    const pricing = computeNextPrice({
      basePrice: Number(product.basePrice),
      currentPrice: Number(product.currentPrice),
      viewsCount: product.viewsCount,
      purchasesCount: nextPurchases,
      stockQuantity: nextStock,
      referenceStock: product.referenceStock,
    });

    await prisma.product.update({
      where: { id: product.id },
      data: {
        stockQuantity: nextStock,
        purchasesCount: nextPurchases,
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
    throw new StripeServiceError("Commande Introuvable.", 404);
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

  if (session.payment_status === "paid") {
    await finalizePaidOrder(existingOrder.id);
  }

  const updatedOrder = await prisma.order.findUnique({
    where: { id: existingOrder.id },
    include: { items: true },
  });

  if (!updatedOrder) {
    throw new StripeServiceError("Commande introuvable.", 404);
  }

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
    await prisma.order.update({
      where: { id: order.id },
      data: { status: "CANCELLED" },
    });
    return {
      orderId: order.id,
      orderNumber: order.orderNumber,
      status: "CANCELLED",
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
        await finalizePaidOrder(orderId);
      }
      break;
    }

    case "checkout.session.expired": {
      const session = event.data.object as Stripe.Checkout.Session;
      const orderId = session.metadata?.orderId ?? session.client_reference_id;
      if (orderId) {
        await prisma.order.updateMany({
          where: { id: orderId, status: "PENDING" },
          data: { status: "CANCELLED" },
        });
      }
      break;
    }

    case "payment_intent.payment_failed": {
      const intent = event.data.object as Stripe.PaymentIntent;
      const orderId = intent.metadata?.orderId;
      if (orderId) {
        await prisma.order.updateMany({
          where: { id: orderId, status: "PENDING" },
          data: { status: "PAYMENT_FAILED" },
        });
      }
      break;
    }

    default:
      break;
  }

  return { received: true, eventType: event.type };
}
