import Stripe from "stripe";
import { prisma } from "../lib/prisma.js";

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
  const currency = order.currency.toLowerCase();
  const hasDiscount = Number(order.discountAmount) > 0;
}
