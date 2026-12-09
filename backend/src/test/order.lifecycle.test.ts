import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("../lib/prisma.js", () => ({
  prisma: { $transaction: vi.fn(), order: { findFirst: vi.fn() } },
}));
vi.mock("../logs/publicLog.service.js", () => ({
  logProductPurchase: vi.fn(),
  logPriceIncrease: vi.fn(),
}));

import { prisma } from "../lib/prisma.js";
import {
  getOrderDetails,
  markOrderAsCancelled,
  markOrderAsPaid,
  refundOrder,
} from "../order/order.service.js";

function makeTx() {
  return {
    order: {
      findFirst: vi.fn(),
      findUnique: vi.fn(),
      updateMany: vi.fn(),
    },
    payment: {
      create: vi.fn(),
      updateMany: vi.fn(),
    },
    product: { findUnique: vi.fn(), update: vi.fn() },
  };
}

let tx: ReturnType<typeof makeTx>;

const items = [
  { productId: "p1", productName: "Bunker Ration", quantity: 2 },
  { productId: null, productName: "Ancien produit", quantity: 1 },
];
const orderWith = (status: string) => ({
  id: "o1",
  userId: "u1",
  status,
  totalAmount: "20.00",
  currency: "EUR",
  items,
  user: { firstName: "Ana", lastName: "Test" },
});
const stockRestored = {
  where: { id: "p1" },
  data: { stockQuantity: { increment: 2 }, purchasesCount: 3 },
};

beforeEach(() => {
  vi.resetAllMocks();
  tx = makeTx();
  tx.order.updateMany.mockResolvedValue({ count: 1 });
  tx.payment.create.mockResolvedValue({ id: "pay-1" });
  tx.payment.updateMany.mockResolvedValue({ count: 1 });
  tx.product.findUnique.mockResolvedValue({
    id: "p1",
    name: "Bunker Ration",
    basePrice: "10",
    currentPrice: "10",
    viewsCount: 0,
    purchasesCount: 5,
    stockQuantity: 10,
    referenceStock: 10,
  });
  vi.mocked(prisma.$transaction).mockImplementation((async (callback: any) =>
    callback(tx)) as any);
});

describe("annulation", () => {
  it("annuler une commande en attente rend le stock", async () => {
    tx.order.findFirst.mockResolvedValue(orderWith("CANCELLED"));

    await markOrderAsCancelled("o1", "u1");

    expect(tx.order.updateMany).toHaveBeenCalledWith({
      where: { id: "o1", userId: "u1", status: "PENDING" },
      data: { status: "CANCELLED" },
    });
    expect(tx.product.update).toHaveBeenCalledTimes(1);
    expect(tx.product.update).toHaveBeenCalledWith(stockRestored);
  });

  it("annuler deux fois ne rend pas le stock deux fois", async () => {
    tx.order.updateMany.mockResolvedValue({ count: 0 });
    tx.order.findFirst.mockResolvedValue(orderWith("CANCELLED"));

    await markOrderAsCancelled("o1", "u1");

    expect(tx.product.update).not.toHaveBeenCalled();
  });

  it("refuse d'annuler une commande déjà payée", async () => {
    tx.order.updateMany.mockResolvedValue({ count: 0 });
    tx.order.findFirst.mockResolvedValue(orderWith("PAID"));

    await expect(markOrderAsCancelled("o1", "u1")).rejects.toMatchObject({
      statusCode: 409,
      code: "ORDER_CANNOT_BE_CANCELLED",
    });
    expect(tx.product.update).not.toHaveBeenCalled();
  });

  it("un utilisateur ne peut pas annuler la commande d'un autre", async () => {
    tx.order.updateMany.mockResolvedValue({ count: 0 });
    tx.order.findFirst.mockResolvedValue(null);

    await expect(markOrderAsCancelled("o1", "intrus")).rejects.toMatchObject({
      statusCode: 404,
      code: "ORDER_NOT_FOUND",
    });
    expect(tx.order.findFirst).toHaveBeenCalledWith(
      expect.objectContaining({ where: { id: "o1", userId: "intrus" } }),
    );
  });
});

describe("consultation", () => {
  it("un utilisateur ne peut pas lire la commande d'un autre", async () => {
    vi.mocked(prisma.order.findFirst).mockResolvedValue(null);

    await expect(getOrderDetails("intrus", "o1")).rejects.toMatchObject({
      statusCode: 404,
      code: "ORDER_NOT_FOUND",
    });
    expect(prisma.order.findFirst).toHaveBeenCalledWith(
      expect.objectContaining({ where: { id: "o1", userId: "intrus" } }),
    );
  });
});

describe("paiement", () => {
  it("marque payée une commande en attente, enregistre le Payment et met le prix du produit à jour", async () => {
    tx.order.findUnique.mockResolvedValue(orderWith("PAID"));

    await markOrderAsPaid("o1", "pi_123");

    expect(tx.order.updateMany).toHaveBeenCalledWith({
      where: { id: "o1", status: "PENDING" },
      data: { status: "PAID" },
    });
    expect(tx.payment.create).toHaveBeenCalledWith({
      data: {
        orderId: "o1",
        provider: "STRIPE",
        providerPaymentId: "pi_123",
        amount: "20.00",
        currency: "EUR",
        status: "SUCCEEDED",
      },
    });
    expect(tx.product.update).toHaveBeenCalledTimes(1);
  });

  it("est sans effet si la commande est déjà payée (webhook reçu deux fois)", async () => {
    tx.order.updateMany.mockResolvedValue({ count: 0 });
    tx.order.findUnique.mockResolvedValue(orderWith("PAID"));

    await markOrderAsPaid("o1");

    expect(tx.payment.create).not.toHaveBeenCalled();
    expect(tx.product.update).not.toHaveBeenCalled();
  });

  it.each(["CANCELLED", "REFUNDED", "PAYMENT_FAILED"])(
    "refuse de payer une commande %s",
    async (status) => {
      tx.order.updateMany.mockResolvedValue({ count: 0 });
      tx.order.findUnique.mockResolvedValue(orderWith(status));

      await expect(markOrderAsPaid("o1")).rejects.toMatchObject({
        statusCode: 409,
        code: "ORDER_CANNOT_BE_PAID",
      });
      expect(tx.product.update).not.toHaveBeenCalled();
    },
  );
});

describe("remboursement", () => {
  it("rembourse une commande payée, met le Payment en REFUNDED et rend le stock par défaut", async () => {
    tx.order.findUnique.mockResolvedValue(orderWith("REFUNDED"));

    await refundOrder("o1");

    expect(tx.order.updateMany).toHaveBeenCalledWith({
      where: { id: "o1", status: "PAID" },
      data: { status: "REFUNDED" },
    });
    expect(tx.payment.updateMany).toHaveBeenCalledWith({
      where: { orderId: "o1", status: "SUCCEEDED" },
      data: { status: "REFUNDED" },
    });
    expect(tx.product.update).toHaveBeenCalledWith(stockRestored);
  });

  it("ne rend pas le stock si l'administrateur le refuse", async () => {
    tx.order.findUnique.mockResolvedValue(orderWith("REFUNDED"));

    await refundOrder("o1", false);

    expect(tx.product.update).not.toHaveBeenCalled();
    expect(tx.order.updateMany).toHaveBeenCalled();
  });

  it("refuse de rembourser une commande non payée", async () => {
    tx.order.updateMany.mockResolvedValue({ count: 0 });
    tx.order.findUnique.mockResolvedValue(orderWith("PENDING"));

    await expect(refundOrder("o1")).rejects.toMatchObject({
      statusCode: 409,
      code: "ORDER_CANNOT_BE_REFUNDED",
    });
    expect(tx.product.update).not.toHaveBeenCalled();
  });
});
