import { prisma } from "../lib/prisma.js";
import { logPriceIncrease } from "../logs/publicLog.service.js";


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

  const demande = params.viewsCount * 0.05 + params.purchasesCount * 0.5;
  const ecartStock = (params.stockQuantity - safeRefStock) / safeRefStock;

  const multiplicateur = 1 + demande * 0.02 - ecartStock * 0.15;
  const prixBrut = params.currentPrice * multiplicateur;

  const prixMin = params.basePrice * 0.5;
  const prixMax = params.basePrice * 2.0;

  let prixFinal = prixBrut;
  if (prixBrut < prixMin) prixFinal = prixMin;
  else if (prixBrut > prixMax) prixFinal = prixMax;

  prixFinal = roundToTwoDecimals(prixFinal);

  const ancienPrix = roundToTwoDecimals(params.currentPrice);
  let trend: PrismaTrend = "FLAT";
  if (prixFinal > ancienPrix) trend = "UP";
  else if (prixFinal < ancienPrix) trend = "DOWN";

  return {
    previousPrice: ancienPrix,
    currentPrice: prixFinal,
    trend,
  };
}

function formatProductResponse(product: {
  id: string;
  name: string;
  description: string | null;
  imageUrl: string | null;
  stockQuantity: number;
  referenceStock: number;
  basePrice: unknown;
  currentPrice: unknown;
  previousPrice: unknown;
  trend: string;
  viewsCount: number;
  purchasesCount: number;
  updatedAt: Date;
}) {
  return {
    id: product.id,
    name: product.name,
    description: product.description,
    imageUrl: product.imageUrl,
    stockQuantity: product.stockQuantity,
    referenceStock: product.referenceStock,
    basePrice: Number(product.basePrice),
    currentPrice: Number(product.currentPrice),
    previousPrice:
      product.previousPrice !== null ? Number(product.previousPrice) : null,
    trend: product.trend.toLowerCase() as "up" | "down" | "flat",
    viewsCount: product.viewsCount,
    purchasesCount: product.purchasesCount,
    updatedAt: product.updatedAt,
  };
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
        _count: {
          select: { likes: true },
        },
      },
    }),
    prisma.product.count(),
  ]);

  return {
    data: products.map((product) => ({
      productId: product.id,
      nom: product.name,
      prix: product.currentPrice,
      likesCount: product._count.likes,
    })),
    page,
    limit,
    total,
    totalPage: Math.ceil(total / limit),
  };
}

export async function getProductById(id: string, userRole?: string) {
  const product = await prisma.product.findUnique({ where: { id } });
  if (!product) return null;

  const nextViews = product.viewsCount + 1;
  const shouldAdjustPrice = userRole === "USER";
  const pricing = shouldAdjustPrice ? computeNextPrice({
    basePrice: Number(product.basePrice),
    currentPrice: Number(product.currentPrice),
    viewsCount: nextViews,
    purchasesCount: product.purchasesCount,
    stockQuantity: product.stockQuantity,
    referenceStock: product.referenceStock,
  }) : null;

  const updated = await prisma.product.update({
    where: { id },
    data: {
      viewsCount: nextViews,
      ...(pricing && {
        previousPrice: pricing.previousPrice,
        currentPrice: pricing.currentPrice,
        trend: pricing.trend,
      }),
    },
  });

  return formatProductResponse(updated);
}

export async function purchaseProduct(id: string, quantity = 1, userRole?: string) {
  const product = await prisma.product.findUnique({ where: { id } });
  if (!product) {
    throw new ProductServiceError("Produit Introuvable.", 404);
  }

  if (product.stockQuantity < quantity) {
    throw new ProductServiceError("Stock insuffisant pour cet achat.", 409);
  }

  const nextStock = product.stockQuantity - quantity;
  const nextPurchases = product.purchasesCount + quantity;
  const shouldAdjustPrice = userRole === "USER";

  const pricing = shouldAdjustPrice ? computeNextPrice({
    basePrice: Number(product.basePrice),
    currentPrice: Number(product.currentPrice),
    viewsCount: product.viewsCount,
    purchasesCount: nextPurchases,
    stockQuantity: nextStock,
    referenceStock: product.referenceStock,
  }) : null;

const updated = await prisma.product.update({
    where: { id },
    data: {
      stockQuantity: nextStock,
      purchasesCount: nextPurchases,
      ...(pricing && {
        previousPrice: pricing.previousPrice,
        currentPrice: pricing.currentPrice,
        trend: pricing.trend,
      }),
    },
  });

  if (pricing && pricing.trend === "UP") {
    void logPriceIncrease({
      productName: updated.name,
      oldPrice: pricing.previousPrice,
      newPrice: pricing.currentPrice,
    });
  }

  return formatProductResponse(updated);
}

export async function runPriceMarketDecay() {
  const products = await prisma.product.findMany({ where: { isActive: true } });

  for (const product of products) {
    const decayedViews = Math.floor(product.viewsCount * 0.8);
    const decayedPurchases = Math.floor(product.purchasesCount * 0.8);

    const restocked =
      product.stockQuantity < product.referenceStock
        ? product.stockQuantity + 1
        : product.stockQuantity;

    const pricing = computeNextPrice({
      basePrice: Number(product.basePrice),
      currentPrice: Number(product.currentPrice),
      viewsCount: decayedViews,
      purchasesCount: decayedPurchases,
      stockQuantity: restocked,
      referenceStock: product.referenceStock,
    });

    await prisma.product.update({
      where: { id: product.id },
      data: {
        viewsCount: decayedViews,
        purchasesCount: decayedPurchases,
        stockQuantity: restocked,
        previousPrice: pricing.previousPrice,
        currentPrice: pricing.currentPrice,
        trend: pricing.trend,
      },
    });
  }
}

export function startPriceDecayjob(intervalMs = 60_000): NodeJS.Timeout {
  const timer = setInterval(() => {
    void runPriceMarketDecay().catch((err) => {
      console.error("Erreur de mise à jour des prix :", err);
    });
  }, intervalMs);

  timer.unref();
  return timer;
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

function slugify(text: string): string {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9 -]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-");
}

export async function createProduct(data: {
  name: string;
  currentPrice: number;
  stockQuantity: number;
  description: string | null;
  type: "ALIMENTAIRE" | "EQUIPEMENT" | "AUTRE";
}) {
  const baseSlug = slugify(data.name) || "produit";

  let slug = baseSlug;
  let suffix = 2;

  while (
    await prisma.product.findUnique({
      where: { slug },
      select: { id: true },
    })
  ) {
    slug = `${baseSlug}-${suffix}`;
    suffix++;
  }

  return prisma.product.create({
    data: {
      name: data.name,
      slug,
      description: data.description,
      type: data.type,
      basePrice: data.currentPrice,
      currentPrice: data.currentPrice,
      stockQuantity: data.stockQuantity,
      referenceStock: data.stockQuantity,
    },
  });
}

