import request from "supertest";
import Stripe from "stripe";
import {
  afterAll,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";

const orders = vi.hoisted(() => ({
  markOrderAsPaid: vi.fn(),
  markOrderAsCancelled: vi.fn(),
  markOrderAsPaymentFailed: vi.fn(),
}));

vi.mock("../lib/prisma.js", () => ({
  prisma: { order: { findUnique: vi.fn() } },
}));
vi.mock("../queues/checkEmail.queue.js", () => ({
  verificationEmailQueue: { add: vi.fn() },
}));
vi.mock("../order/order.service.js", () => ({
  OrderService: class {
    markOrderAsPaid = orders.markOrderAsPaid;
    markOrderAsCancelled = orders.markOrderAsCancelled;
    markOrderAsPaymentFailed = orders.markOrderAsPaymentFailed;
    getOrderDetails = vi.fn();
  },
}));

import { app } from "../app.js";
import { prisma } from "../lib/prisma.js";

const WEBHOOK_SECRET = "whsec_secret_de_test";
const URL = "/api/v1/stripe/webhook";
const stripe = new Stripe("sk_test_factice");

beforeAll(() => {
  vi.stubEnv("STRIPE_SECRET_KEY", "sk_test_factice");
  vi.stubEnv("STRIPE_WEBHOOK_SECRET", WEBHOOK_SECRET);
});
afterAll(() => vi.unstubAllEnvs());
beforeEach(() => vi.resetAllMocks());

// Fabrique un évènement Stripe et sa vraie signature, comme le ferait Stripe.
function signedEvent(type: string, secret = WEBHOOK_SECRET) {
  const payload = JSON.stringify({
    id: "evt_test_1",
    object: "event",
    type,
    data: {
      object: {
        id: "cs_test_1",
        object: "checkout.session",
        metadata: { orderId: "order-1" },
      },
    },
  });
  const signature = stripe.webhooks.generateTestHeaderString({
    payload,
    secret,
  });
  return { payload, signature };
}

function post(payload: string, signature?: string) {
  const req = request(app).post(URL).set("Content-Type", "application/json");
  if (signature) req.set("Stripe-Signature", signature);
  return req.send(payload);
}

describe("POST /api/v1/stripe/webhook", () => {
  it("signature valide : la commande est marquée payée", async () => {
    const { payload, signature } = signedEvent("checkout.session.completed");

    const res = await post(payload, signature);

    expect(res.status).toBe(200);
    expect(res.body).toEqual({
      received: true,
      eventType: "checkout.session.completed",
    });
    expect(orders.markOrderAsPaid).toHaveBeenCalledWith("order-1", null);
  });

  it("mauvaise signature : refusé et la commande n'est pas touchée", async () => {
    const { payload, signature } = signedEvent(
      "checkout.session.completed",
      "whsec_pirate",
    );

    const res = await post(payload, signature);

    expect(res.status).toBe(400);
    expect(orders.markOrderAsPaid).not.toHaveBeenCalled();
  });

  it("sans en-tête de signature : refusé", async () => {
    const { payload } = signedEvent("checkout.session.completed");

    const res = await post(payload);

    expect(res.status).toBe(400);
    expect(orders.markOrderAsPaid).not.toHaveBeenCalled();
  });

  it("session expirée : la commande est annulée (le stock est libéré)", async () => {
    vi.mocked(prisma.order.findUnique).mockResolvedValue({
      id: "order-1",
      userId: "u1",
    } as any);
    const { payload, signature } = signedEvent("checkout.session.expired");

    const res = await post(payload, signature);

    expect(res.status).toBe(200);
    expect(orders.markOrderAsCancelled).toHaveBeenCalledWith("order-1", "u1");
  });
});
