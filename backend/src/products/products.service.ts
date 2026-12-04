import { prisma } from "../lib/prisma.js";

type PrismaTrend = "UP" | "DOWN" | "FLAT";

export class ProductServiceError extends Error {
  statusCode: number;

  constructor(message: string, statusCode: number) {
    super(message);
    this.statusCode = statusCode;
  }
}

function roundToTwoDecimals(value: number): number {
  return Math.round(value * 100) / 100;
}

export function computeNextPrice(params: {
  basePrice: number;
  currentPrice: number;
  viewsCount: number;
  purchasesCount: number;
  stockQuantity: number;
  referenceStock: number;
}): { previousPrice: number; currentPrice: number; trend: PrismaTrend } {
  const safeRefStock = Math.max(1, params.referenceStock);

  const demande = params.viewsCount * 0.05 + params.purchasesCount + 0.5;
  const ecartStock = (params.stockQuantity - safeRefStock) / safeRefStock;

  const multiplicateur = 1 + demande * 0.02 - ecartStock * 0.15;
}

export async function getProducts(page: number, limit: number) {
  const [products, total] = await Promise.all([
    prisma.product.findMany({
      skip: (page - 1) * limit,
      take: limit,
      orderBy: { id: "asc" },
      select: {
        id: true,
        name: true,
        currentPrice: true,
      },
    }),
    prisma.product.count(),
  ]);

  return {
    data: products.map((db) => ({
      productId: db.id,
      nom: db.name,
      prix: db.currentPrice,
    })),
    page,
    limit,
    total,
    totalPage: Math.ceil(total / limit),
  };
}

export async function getProductById(id: string) {
  return prisma.product.findUnique({
    where: { id },
    select: {
      name: true,
      currentPrice: true,
      imageUrl: true,
      description: true,
      stockQuantity: true,
    },
  });
}
export async function updateProduct(
  id: string,
  data: {
    name: string;
    currentPrice: number;
    description: string | null;
    stockQuantity: number;
  },
) {
  return prisma.product.update({
    where: { id },
    data: {
      name: data.name,
      currentPrice: data.currentPrice,
      description: data.description,
      stockQuantity: data.stockQuantity,
    },
    select: {
      id: true,
      name: true,
      currentPrice: true,
      description: true,
      stockQuantity: true,
      imageUrl: true,
    },
  });
}
