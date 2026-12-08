import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("../lib/prisma.js", () => ({ prisma: { $transaction: vi.fn() } }));
vi.mock("../logs/publicLog.service.js", () => ({
  logProductPurchase: vi.fn(),
  logPriceIncrease: vi.fn(),
}));

import { prisma } from "../lib/prisma.js";
import { OrderService } from "../order/order.service.js";

const service = new OrderService();

// Faux client de transaction : on observe ce que le service lit et écrit en base.
function makeTx() {
  return {
    user: {
      findUnique: vi.fn().mockResolvedValue({
        firstName: "Ana",
        lastName: "Test",
        email: "ana@test.fr",
        isBanned: false,
      }),
    },
    product: { findMany: vi.fn(), update: vi.fn() },
    discount: { findUnique: vi.fn() },
    order: {
      create: vi.fn(async ({ data }: any) => ({ id: "order-1", ...data })),
    },
  };
}

let tx: ReturnType<typeof makeTx>;

const lamp = { id: "p1", name: "Lampe", currentPrice: "19.99", stockQuantity: 10 };
const pile = { id: "p2", name: "Pile", currentPrice: "5.50", stockQuantity: 5 };
const promo = {
  id: "d1",
  code: "PROMO",
  type: "PERCENTAGE",
  amount: "15",
  isActive: true,
  startsAt: null,
  expiresAt: null,
};
const DAY = 24 * 60 * 60 * 1000;

function createdData() {
  return tx.order.create.mock.calls[0][0].data;
}

beforeEach(() => {
  vi.resetAllMocks();
  tx = makeTx();
  vi.mocked(prisma.$transaction).mockImplementation(
    (async (callback: any) => callback(tx)) as any,
  );
});

describe("OrderService.createOrder : prix et stock", () => {
  it("calcule le total avec les prix de la base, arrondi au centime", async () => {
    tx.product.findMany.mockResolvedValue([lamp, pile]);

    await service.createOrder("u1", {
      items: [
        { productId: "p1", quantity: 3 },
        { productId: "p2", quantity: 2 },
      ],
    });

    // 3 × 19,99 + 2 × 5,50 = 70,97
    expect(createdData()).toMatchObject({
      userId: "u1",
      subtotalAmount: 70.97,
      discountAmount: 0,
      totalAmount: 70.97,
      status: "PENDING",
    });
    expect(createdData().items.create).toEqual([
      { productId: "p1", productName: "Lampe", unitPrice: "19.99", quantity: 3 },
      { productId: "p2", productName: "Pile", unitPrice: "5.50", quantity: 2 },
    ]);
  });

  it("retire du stock les quantités commandées", async () => {
    tx.product.findMany.mockResolvedValue([lamp]);

    await service.createOrder("u1", { items: [{ productId: "p1", quantity: 3 }] });

    expect(tx.product.update).toHaveBeenCalledWith({
      where: { id: "p1" },
      data: { stockQuantity: { decrement: 3 }, purchasesCount: { increment: 3 } },
    });
  });

  it("refuse la commande si le stock est insuffisant, sans rien modifier", async () => {
    tx.product.findMany.mockResolvedValue([{ ...pile, stockQuantity: 2 }]);

    await expect(
      service.createOrder("u1", { items: [{ productId: "p2", quantity: 3 }] }),
    ).rejects.toThrow("INSUFFICIENT_STOCK_PILE");

    expect(tx.product.update).not.toHaveBeenCalled();
    expect(tx.order.create).not.toHaveBeenCalled();
  });

  it("accepte une quantité exactement égale au stock", async () => {
    tx.product.findMany.mockResolvedValue([{ ...pile, stockQuantity: 2 }]);

    await expect(
      service.createOrder("u1", { items: [{ productId: "p2", quantity: 2 }] }),
    ).resolves.toBeDefined();
  });

  it("refuse un produit inconnu ou inactif", async () => {
    tx.product.findMany.mockResolvedValue([]);

    await expect(
      service.createOrder("u1", { items: [{ productId: "p1", quantity: 1 }] }),
    ).rejects.toThrow("PRODUCT_NOT_FOUND");

    expect(tx.order.create).not.toHaveBeenCalled();
  });

  it.each([
    ["banni", { firstName: "A", lastName: "B", email: "a@b.fr", isBanned: true }],
    ["introuvable", null],
  ])("refuse de commander pour un compte %s", async (_label, customer) => {
    tx.user.findUnique.mockResolvedValue(customer);

    await expect(
      service.createOrder("u1", { items: [{ productId: "p1", quantity: 1 }] }),
    ).rejects.toThrow("USER_NOT_ELIGIBLE");

    expect(tx.order.create).not.toHaveBeenCalled();
  });
});

describe("OrderService.createOrder : codes de réduction", () => {
  it("applique une remise en pourcentage, arrondie au centime", async () => {
    tx.product.findMany.mockResolvedValue([lamp]);
    tx.discount.findUnique.mockResolvedValue(promo);

    await service.createOrder("u1", {
      items: [{ productId: "p1", quantity: 3 }],
      discountCode: "promo",
    });

    // 15 % de 59,97 = 8,9955 -> 9,00
    expect(createdData()).toMatchObject({
      subtotalAmount: 59.97,
      discountAmount: 9,
      totalAmount: 50.97,
      discountId: "d1",
      discountCode: "PROMO",
    });
  });

  it("plafonne une remise fixe au sous-total : le total n'est jamais négatif", async () => {
    tx.product.findMany.mockResolvedValue([lamp]);
    tx.discount.findUnique.mockResolvedValue({
      ...promo,
      type: "FIXED_AMOUNT",
      amount: "100",
    });

    await service.createOrder("u1", {
      items: [{ productId: "p1", quantity: 3 }],
      discountCode: "PROMO",
    });

    expect(createdData()).toMatchObject({ discountAmount: 59.97, totalAmount: 0 });
  });

  it.each([
    ["inconnu", null],
    ["désactivé", { ...promo, isActive: false }],
    ["expiré", { ...promo, expiresAt: new Date(Date.now() - DAY) }],
    ["pas encore valable", { ...promo, startsAt: new Date(Date.now() + DAY) }],
  ])("refuse un code %s", async (_label, discount) => {
    tx.product.findMany.mockResolvedValue([lamp]);
    tx.discount.findUnique.mockResolvedValue(discount);

    await expect(
      service.createOrder("u1", {
        items: [{ productId: "p1", quantity: 1 }],
        discountCode: "PROMO",
      }),
    ).rejects.toThrow("INVALID_OR_EXPIRED_DISCOUNT");

    expect(tx.order.create).not.toHaveBeenCalled();
  });
});
