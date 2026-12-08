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

// session.payment_intent est soit un identifiant (string), soit un objet déplié, soit null
function extractPaymentIntentId(
  paymentIntent: string | Stripe.PaymentIntent | null | undefined,
): string | null {
  if (!paymentIntent) {
    return null;
  }
  return typeof paymentIntent === "string" ? paymentIntent : paymentIntent.id;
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

export async function createCheckoutSessionForOrder(params: {
  orderId: string;
  requesterUserId: string;
  requesterRole?: string;
  requestOrigin?: string;
}) {
  const order = await prisma.order.findUnique({
    where: { id: params.orderId },
    include: { items: true },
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
    await orderService.markOrderAsPaid(
      existingOrder.id,
      extractPaymentIntentId(session.payment_intent),
    );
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

/**
 * Rembourse INTÉGRALEMENT une commande payée : Stripe d'abord, puis la base.
 * - Stripe d'abord : si Stripe refuse, rien n'a bougé en base (statut et stock intacts).
 * - Clé d'idempotence fixe par commande : si la base échoue après un remboursement Stripe
 *   réussi, relancer l'appel ne rembourse PAS une seconde fois et termine la mise à jour.
 */
export async function refundOrderPayment(
  orderId: string,
  restoreStock: boolean,
) {
  const order = await prisma.order.findUnique({
    where: { id: orderId },
    select: { id: true, status: true, stripePaymentIntentId: true },
  });

  if (!order) {
    throw new StripeServiceError("Commande introuvable.", 404);
  }

  // Déjà remboursée : on ne touche ni à Stripe ni au stock
  if (order.status === "REFUNDED") {
    return orderService.refundOrder(orderId, restoreStock);
  }

  if (order.status !== "PAID") {
    throw new StripeServiceError(
      `Seule une commande payée peut être remboursée (statut actuel : ${order.status}).`,
      409,
    );
  }

  if (!order.stripePaymentIntentId) {
    throw new StripeServiceError(
      "Aucun paiement Stripe n'est enregistré pour cette commande : à rembourser depuis le tableau de bord Stripe.",
      409,
    );
  }

  const stripe = getStripeClient();

  try {
    await stripe.refunds.create(
      {
        payment_intent: order.stripePaymentIntentId,
        metadata: { orderId: order.id },
      },
      { idempotencyKey: `refund-order-${order.id}` },
    );
  } catch (error) {
    // Déjà remboursée côté Stripe (ex. depuis leur tableau de bord) : on aligne notre base
    const stripeCode = (error as { code?: string }).code;
    if (stripeCode !== "charge_already_refunded") {
      const message =
        error instanceof Error ? error.message : "erreur inconnue";
      throw new StripeServiceError(
        `Stripe a refusé le remboursement : ${message}`,
        502,
      );
    }
  }

  return orderService.refundOrder(orderId, restoreStock);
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
        await orderService.markOrderAsPaid(
          orderId,
          extractPaymentIntentId(session.payment_intent),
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
