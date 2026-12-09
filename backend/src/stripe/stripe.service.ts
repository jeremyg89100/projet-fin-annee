import Stripe from "stripe";
import { env } from "../config/env.js";
import { AppError } from "../lib/errors.js";
import { prisma } from "../lib/prisma.js";
import type {
  CreateCheckoutSessionParams,
  VerifyCheckoutSessionParams,
} from "../schemas/stripe.schema.js";
import {
  getOrderDetails,
  markOrderAsCancelled,
  markOrderAsPaid,
  markOrderAsPaymentFailed,
  refundOrder,
} from "../order/order.service.js";

let cachedStripeClient: Stripe | null = null;

function getStripeClient(): Stripe {
  if (cachedStripeClient) {
    return cachedStripeClient;
  }

  const secretKey = env.STRIPE_SECRET_KEY?.trim();
  if (!secretKey) {
    throw new AppError(
      503,
      "Le paiement Stripe n'est pas configuré sur le serveur.",
      "STRIPE_NOT_CONFIGURED",
    );
  }

  cachedStripeClient = new Stripe(secretKey);
  return cachedStripeClient;
}

function toCents(amount: unknown): number {
  return Math.round(Number(amount) * 100);
}

function extractPaymentIntentId(
  paymentIntent: string | Stripe.PaymentIntent | null | undefined,
): string | null {
  if (!paymentIntent) {
    return null;
  }
  if (typeof paymentIntent === "string") {
    return paymentIntent;
  }
  return paymentIntent.id;
}

function resolveFrontendUrl(requestOrigin?: string): string {
  const defaultUrl = env.FRONTEND_URL.replace(/\/$/, "");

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

// on se fait une petite fonction d'aide sinon c'est ignoble...
function getErrorStatusCode(error: unknown): number | null {
  if (error instanceof AppError) {
    return error.statusCode;
  }

  return null;
}

// initie une transition d'état de commande pour ignorer toutes les erreurs sans rapport avec stripe et éviter un retry de 72h en boucle
async function runWebhookTransition(
  eventType: string,
  orderId: string,
  action: () => Promise<unknown>,
): Promise<void> {
  try {
    await action();
  } catch (error) {
    const statusCode = getErrorStatusCode(error);
    const isIgnorableWebhookError = statusCode === 404 || statusCode === 409;

    if (isIgnorableWebhookError) {
      const errorMessage =
        error instanceof Error ? error.message : String(error);
      console.warn(
        `[stripe-webhook] Transition ignorée (${eventType}, commande ${orderId}) : ${errorMessage}`,
      );
      return;
    }

    throw error;
  }
}

export async function createCheckoutSessionForOrder(
  params: CreateCheckoutSessionParams,
) {
  const order = await prisma.order.findUnique({
    where: { id: params.orderId },
    include: { items: true },
  });

  if (!order) {
    throw new AppError(404, "Commande introuvable.", "ORDER_NOT_FOUND");
  }

  if (
    order.userId !== params.requesterUserId &&
    params.requesterRole !== "ADMIN"
  ) {
    throw new AppError(
      403,
      "Vous n'avez pas accès à cette commande.",
      "ORDER_FORBIDDEN",
    );
  }

  if (order.status !== "PENDING") {
    throw new AppError(
      409,
      `Cette commande ne peut plus être payée (statut actuel : ${order.status}).`,
      "ORDER_NOT_PAYABLE",
    );
  }

  if (order.items.length === 0) {
    throw new AppError(
      400,
      "La commande ne contient aucun article.",
      "ORDER_EMPTY",
    );
  }

  if (toCents(order.totalAmount) < 50) {
    throw new AppError(
      400,
      "Le montant minimum pour un paiement est de 0,50 €.",
      "AMOUNT_TOO_LOW",
    );
  }

  const stripe = getStripeClient();
  const frontendUrl = resolveFrontendUrl(params.requestOrigin);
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
    throw new AppError(
      502,
      "Stripe n'a pas renvoyé d'URL de paiement.",
      "STRIPE_NO_URL",
    );
  }

  return {
    sessionId: session.id,
    url: session.url,
  };
}

export async function verifyCheckoutSession(
  params: VerifyCheckoutSessionParams,
) {
  const stripe = getStripeClient();

  let session: Stripe.Checkout.Session;
  try {
    session = await stripe.checkout.sessions.retrieve(params.sessionId);
  } catch {
    throw new AppError(
      404,
      "Session de paiement introuvable.",
      "STRIPE_SESSION_NOT_FOUND",
    );
  }

  const orderId = session.metadata?.orderId ?? session.client_reference_id;
  if (!orderId) {
    throw new AppError(
      404,
      "Aucune commande associée à cette session de paiement.",
      "ORDER_NOT_FOUND",
    );
  }

  const existingOrder = await prisma.order.findUnique({
    where: { id: orderId },
    include: { items: true },
  });

  if (!existingOrder) {
    throw new AppError(404, "Commande introuvable.", "ORDER_NOT_FOUND");
  }

  if (
    existingOrder.userId !== params.requesterUserId &&
    params.requesterRole !== "ADMIN"
  ) {
    throw new AppError(
      403,
      "Vous n'avez pas accès à cette commande.",
      "ORDER_FORBIDDEN",
    );
  }

  if (session.payment_status === "paid" && existingOrder.status === "PENDING") {
    await markOrderAsPaid(
      existingOrder.id,
      extractPaymentIntentId(session.payment_intent),
    );
  }

  const updatedOrder = await getOrderDetails(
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

export async function refundOrderPayment(
  orderId: string,
  restoreStock: boolean,
) {
  const order = await prisma.order.findUnique({
    where: { id: orderId },
    select: {
      id: true,
      status: true,
      payments: {
        where: { provider: "STRIPE", status: "SUCCEEDED" },
        orderBy: { createdAt: "desc" },
        take: 1,
        select: { providerPaymentId: true },
      },
    },
  });

  if (!order) {
    throw new AppError(404, "Commande introuvable.", "ORDER_NOT_FOUND");
  }

  // Déjà remboursée : on ne touche ni à Stripe ni au stock
  if (order.status === "REFUNDED") {
    return refundOrder(orderId, restoreStock);
  }

  if (order.status !== "PAID") {
    throw new AppError(
      409,
      `Seule une commande payée peut être remboursée (statut actuel : ${order.status}).`,
      "ORDER_NOT_REFUNDABLE",
    );
  }

  const paymentIntentId = order.payments[0]?.providerPaymentId;
  if (!paymentIntentId) {
    throw new AppError(
      409,
      "Aucun paiement Stripe n'est enregistré pour cette commande : à rembourser depuis le tableau de bord Stripe.",
      "PAYMENT_INTENT_MISSING",
    );
  }

  const stripe = getStripeClient();

  try {
    await stripe.refunds.create(
      {
        payment_intent: paymentIntentId,
        metadata: { orderId: order.id },
      },
      { idempotencyKey: `refund-order-${order.id}` },
    );
  } catch (error) {
    //
    const stripeCode = (error as { code?: string }).code;
    if (stripeCode !== "charge_already_refunded") {
      const message =
        error instanceof Error ? error.message : "erreur inconnue";
      throw new AppError(
        502,
        `Stripe a refusé le remboursement : ${message}`,
        "STRIPE_REFUND_FAILED",
      );
    }
  }

  return refundOrder(orderId, restoreStock);
}

export async function handleStripeWebhook(rawBody: Buffer, signature: string) {
  const webhookSecret = env.STRIPE_WEBHOOK_SECRET?.trim();
  if (!webhookSecret) {
    throw new AppError(
      500,
      "STRIPE_WEBHOOK_SECRET manquante dans le .env",
      "STRIPE_WEBHOOK_NOT_CONFIGURED",
    );
  }

  const stripe = getStripeClient();

  let event: Stripe.Event;
  try {
    event = stripe.webhooks.constructEvent(rawBody, signature, webhookSecret);
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Signature invalide";

    throw new AppError(
      400,
      `Signature webhook invalide : ${message}`,
      "INVALID_WEBHOOK_SIGNATURE",
    );
  }

  switch (event.type) {
    case "checkout.session.completed": {
      const session = event.data.object as Stripe.Checkout.Session;
      const orderId = session.metadata?.orderId ?? session.client_reference_id;

      if (orderId) {
        await runWebhookTransition(event.type, orderId, () =>
          markOrderAsPaid(
            orderId,
            extractPaymentIntentId(session.payment_intent),
          ),
        );
      }
      break;
    }

    case "checkout.session.expired": {
      const session = event.data.object as Stripe.Checkout.Session;
      const orderId = session.metadata?.orderId ?? session.client_reference_id;

      if (orderId) {
        const order = await prisma.order.findUnique({
          where: { id: orderId },
          select: { id: true, userId: true, status: true },
        });

        if (order && order.status === "PENDING") {
          await runWebhookTransition(event.type, orderId, () =>
            markOrderAsCancelled(order.id, order.userId),
          );
        }
      }
      break;
    }

    case "payment_intent.payment_failed": {
      const intent = event.data.object as Stripe.PaymentIntent;
      const orderId = intent.metadata?.orderId;

      if (orderId) {
        await runWebhookTransition(event.type, orderId, () =>
          markOrderAsPaymentFailed(orderId),
        );
      }
      break;
    }

    default:
      break;
  }

  return { received: true, eventType: event.type };
}
