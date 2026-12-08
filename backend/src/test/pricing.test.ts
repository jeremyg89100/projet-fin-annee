import { describe, expect, it, vi } from "vitest";

vi.mock("../lib/prisma.js", () => ({ prisma: {} }));
vi.mock("../logs/publicLog.service.js", () => ({ logPriceIncrease: vi.fn() }));

import { computeNextPrice } from "../products/products.service.js";

const base = {
  basePrice: 10,
  currentPrice: 10,
  viewsCount: 0,
  purchasesCount: 0,
  stockQuantity: 10,
  referenceStock: 10,
};

describe("computeNextPrice", () => {
  it("le prix ne dépasse jamais 200 % du prix de base, même avec une très forte demande", () => {
    const result = computeNextPrice({
      ...base,
      viewsCount: 100_000,
      purchasesCount: 10_000,
      stockQuantity: 0,
    });

    expect(result.currentPrice).toBe(20);
    expect(result.trend).toBe("UP");
  });

  it("le prix ne descend jamais sous 50 % du prix de base, même avec un stock énorme", () => {
    const result = computeNextPrice({ ...base, stockQuantity: 100_000 });

    expect(result.currentPrice).toBe(5);
    expect(result.trend).toBe("DOWN");
  });

  it("le prix reste stable quand la demande est nulle et le stock au niveau de référence", () => {
    const result = computeNextPrice(base);

    expect(result).toEqual({ previousPrice: 10, currentPrice: 10, trend: "FLAT" });
  });

  it("un stock de référence à 0 ne produit pas de prix invalide", () => {
    const result = computeNextPrice({ ...base, referenceStock: 0, stockQuantity: 3 });

    expect(Number.isFinite(result.currentPrice)).toBe(true);
    expect(result.currentPrice).toBeGreaterThanOrEqual(5);
    expect(result.currentPrice).toBeLessThanOrEqual(20);
  });
});
