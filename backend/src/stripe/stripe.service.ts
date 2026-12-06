import Stripe from "stripe";
import { prisma } from "../lib/prisma.js";
import { logProductPurchase } from "../logs/publicLog.service.js";

let cachedStripeClient: Stripe | null = null;

function getStripeClient(): Stripe {
  if (cachedStripeClient) {
    return cachedStripeClient;
  }

  const secretKey = process.env.STRIPE_SECRET_KEY?.trim();
  if (!secretKey) {
    throw new Error("[stripe] STRIPE_SECRET_KEY manquante dans le .env");
  }

  cachedStripeClient = new Stripe(secretKey);
  return cachedStripeClient;
}

function toCents(amount: unknown): number {
  return Math.round(Number(amount) * 100);
}

export class StripeServiceError extends Error {
  statusCode: number;

  constructor(message: string, statusCode: number) {
    super(message);
    this.statusCode = statusCode;
  }
}

export async function createCheckoutSessionForOrder(orderId: string) {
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

  const stripe = getStripeClient();
  const frontendUrl = (
    process.env.FRONTEND_URL ?? "http://127.0.0.1:5173"
  ).replace(/\/$/, "");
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
    line_items: lineItems,
    success_url: `${frontendUrl}/checkout/success?session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${frontendUrl}/checkout/cancel?order_id=${order.id}`,
  });

  return {
    sessionId: session.id,
    url: session.url,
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
        const paidOrder = await prisma.order.update({
          where: { id: orderId },
          data: { status: "PAID" },
          include: {
            items: true,
            user: { select: { firstName: true, lastName: true } },
          },
        });

        for (const item of paidOrder.items) {
          void logProductPurchase({
            firstName: paidOrder.user.firstName,
            lastName: paidOrder.user.lastName,
            productName: item.productName,
            quantity: item.quantity,
          });
        }
      }
      break;
    }

    case "checkout.session.expired": {
      const session = event.data.object as Stripe.Checkout.Session;
      const orderId = session.metadata?.orderId ?? session.client_reference_id;
      if (orderId) {
        await prisma.order.update({
          where: { id: orderId },
          data: { status: "CANCELLED" },
        });
      }
      break;
    }

    case "payment_intent.payment_failed": {
      const intent = event.data.object as Stripe.PaymentIntent;
      const orderId = intent.metadata?.orderId;
      if (orderId) {
        await prisma.order.update({
          where: { id: orderId },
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
