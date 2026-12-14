import type { Prisma } from "../generated/prisma/client.js";
import { AppError } from "../lib/errors.js";
import { prisma } from "../lib/prisma.js";
import type {
  ComputeNextPriceParams,
  PricingResult,
  PrismaTrend,
  ProductFormatInput,
  UpdateProductInput,
} from "../schemas/product.schema.js";

const MIN_PRICE_FACTOR = 0.5;
const MAX_PRICE_FACTOR = 2.0;
const ABSOLUTE_MIN_PRICE = 0.5;
const PRICE_IMMUNE_ROLES = new Set(["ADMIN", "EDITOR"]);

const VIEW_TRIGGER_THRESHOLD = 3;
const PRICE_DECAY_INTERVAL_MS = 45_000;
const INACTIVITY_BEFORE_DROP_MS = 45_000;
const MAX_STEP_UP_RATIO = 0.06;
const DECAY_COOLING_RATIO = 0.04;
const DECAY_IDLE_DISCOUNT_RATIO = 0.02;

const lastProductActivityAt = new Map<string, number>();

function roundToTwoDecimals(value: number): number {
  return Math.round(value * 100) / 100;
}

function getPriceBounds(basePrice: number) {
  const min = Math.max(ABSOLUTE_MIN_PRICE, basePrice * MIN_PRICE_FACTOR);
  const max = Math.max(min, basePrice * MAX_PRICE_FACTOR);
  return { min, max };
}

function clampPrice(value: number, basePrice: number): number {
  const { min, max } = getPriceBounds(basePrice);
  return roundToTwoDecimals(Math.max(min, Math.min(max, value)));
}

function computeTargetPrice(params: ComputeNextPriceParams): number {
  const safeRefStock = Math.max(1, params.referenceStock);

  const effectiveViews = Math.max(
    0,
    params.viewsCount - (VIEW_TRIGGER_THRESHOLD - 1),
  );
  const viewPressure =
    effectiveViews > 0
      ? Math.min(0.4, Math.log2(1 + effectiveViews / 2) * 0.08)
      : 0;

  const purchasePressure =
    params.purchasesCount > 0
      ? Math.min(0.45, Math.log2(1 + params.purchasesCount) * 0.1)
      : 0;

  const scarcityPressure =
    params.stockQuantity < safeRefStock
      ? ((safeRefStock - params.stockQuantity) / safeRefStock) * 0.15
      : 0;

  const targetMultiplier =
    1 + viewPressure + purchasePressure + scarcityPressure;
  return clampPrice(params.basePrice * targetMultiplier, params.basePrice);
}

export function computeNextPrice(
  params: ComputeNextPriceParams,
): PricingResult {
  const ancienPrix = roundToTwoDecimals(params.currentPrice);

  if (
    params.viewsCount < VIEW_TRIGGER_THRESHOLD &&
    params.purchasesCount <= 0
  ) {
    return {
      previousPrice: ancienPrix,
      currentPrice: ancienPrix,
      trend: "FLAT",
    };
  }

  const targetPrice = computeTargetPrice(params);
  let prixFinal = ancienPrix;

  if (targetPrice > ancienPrix) {
    const gap = targetPrice - ancienPrix;
    const maxStep = Math.max(0.05, ancienPrix * MAX_STEP_UP_RATIO);
    const step = Math.min(gap * 0.35, maxStep);
    prixFinal = clampPrice(ancienPrix + Math.max(0.05, step), params.basePrice);
    if (prixFinal > targetPrice) {
      prixFinal = targetPrice;
    }
  }

  let trend: PrismaTrend = "FLAT";
  if (prixFinal > ancienPrix) trend = "UP";
  else if (prixFinal < ancienPrix) trend = "DOWN";

  return {
    previousPrice: ancienPrix,
    currentPrice: prixFinal,
    trend,
  };
}

function computeDecayedPrice(params: ComputeNextPriceParams): PricingResult {
  const ancienPrix = roundToTwoDecimals(params.currentPrice);
  const { min: prixMin } = getPriceBounds(params.basePrice);
  const targetPrice = computeTargetPrice(params);

  let prixFinal = ancienPrix;

  if (ancienPrix > targetPrice) {
    const drop = Math.max(0.1, ancienPrix * DECAY_COOLING_RATIO);
    prixFinal = clampPrice(
      Math.max(targetPrice, ancienPrix - drop),
      params.basePrice,
    );
  } else if (
    params.viewsCount === 0 &&
    params.purchasesCount === 0 &&
    ancienPrix > prixMin
  ) {
    const drop = Math.max(0.05, ancienPrix * DECAY_IDLE_DISCOUNT_RATIO);
    prixFinal = clampPrice(ancienPrix - drop, params.basePrice);
  }

  let trend: PrismaTrend = "FLAT";
  if (prixFinal < ancienPrix) trend = "DOWN";
  else if (prixFinal > ancienPrix) trend = "UP";

  return {
    previousPrice: ancienPrix,
    currentPrice: prixFinal,
    trend,
  };
}

function formatProductResponse(product: ProductFormatInput) {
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

function buildProductOrderBy(
  sortParam?: string,
): Prisma.ProductOrderByWithRelationInput[] {
  if (!sortParam) {
    return [{ createdAt: "desc" }];
  }

  const orderBy: Prisma.ProductOrderByWithRelationInput[] = [];
  const usedFields = new Set<"price" | "new" | "likes">();

  const parts = sortParam
    .split(",")
    .map((part) => part.trim().toLowerCase())
    .filter(Boolean);

  for (const part of parts) {
    const isDesc = part.startsWith("-");
    const field = isDesc ? part.slice(1) : part;

    if (field === "price" && !usedFields.has("price")) {
      usedFields.add("price");
      orderBy.push({ currentPrice: isDesc ? "desc" : "asc" });
    } else if (field === "new" && !usedFields.has("new")) {
      usedFields.add("new");
      orderBy.push({ createdAt: isDesc ? "desc" : "asc" });
    } else if (field === "likes" && !usedFields.has("likes")) {
        usedFields.add("likes");
        orderBy.push({ likes: {
          _count: isDesc ? "desc" : "asc" 
        }
      });
    }
  }

  return orderBy.length > 0 ? orderBy : [{ createdAt: "desc" }];
}

export async function getProducts(
  page: number,
  limit: number,
  sortParam?: string,
) {
  const orderBy = buildProductOrderBy(sortParam);

  const [products, total] = await Promise.all([
    prisma.product.findMany({
      where: { isActive: true },
      skip: (page - 1) * limit,
      take: limit,
      orderBy,
      select: {
        id: true,
        name: true,
        currentPrice: true,
        previousPrice: true,
        trend: true,
        imageUrl: true,
        _count: {
          select: { likes: true },
        },
      },
    }),
    prisma.product.count({ where: { isActive: true } }),
  ]);

  return {
    data: products.map((product) => ({
      productId: product.id,
      nom: product.name,
      prix: product.currentPrice,
      previousPrice:
        product.previousPrice !== null ? Number(product.previousPrice) : null,
      trend: product.trend.toLowerCase(),
      imageUrl: product.imageUrl,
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
  if (!product) {
    throw new AppError(404, "Produit introuvable.", "PRODUCT_NOT_FOUND");
  }

  if (userRole && PRICE_IMMUNE_ROLES.has(userRole)) {
    return formatProductResponse(product);
  }

  lastProductActivityAt.set(id, Date.now());

  const nextViews = product.viewsCount + 1;
  const currentPriceNum = Number(product.currentPrice);

  const pricing = computeNextPrice({
    basePrice: Number(product.basePrice),
    currentPrice: currentPriceNum,
    viewsCount: nextViews,
    purchasesCount: product.purchasesCount,
    stockQuantity: product.stockQuantity,
    referenceStock: product.referenceStock,
  });

  const priceChanged = pricing.currentPrice !== currentPriceNum;

  const updated = await prisma.product.update({
    where: { id },
    data: {
      viewsCount: nextViews,
      ...(priceChanged && {
        previousPrice: pricing.previousPrice,
        currentPrice: pricing.currentPrice,
        trend: pricing.trend,
      }),
    },
  });

  return formatProductResponse(updated);
}

export async function runPriceMarketDecay() {
  const now = Date.now();
  const products = await prisma.product.findMany({ where: { isActive: true } });

  for (const product of products) {
    const lastActivity = lastProductActivityAt.get(product.id) ?? 0;

    // Si quelqu'un a consulté le produit récemment, on ne fait pas baisser son prix
    if (now - lastActivity < INACTIVITY_BEFORE_DROP_MS) {
      continue;
    }

    const decayedViews =
      product.viewsCount > 0
        ? Math.max(0, Math.floor(product.viewsCount * 0.7) - 1)
        : 0;
    const decayedPurchases =
      product.purchasesCount > 0
        ? Math.max(0, Math.floor(product.purchasesCount * 0.75) - 1)
        : 0;

    const currentPriceNum = Number(product.currentPrice);

    const pricing = computeDecayedPrice({
      basePrice: Number(product.basePrice),
      currentPrice: currentPriceNum,
      viewsCount: decayedViews,
      purchasesCount: decayedPurchases,
      stockQuantity: product.stockQuantity,
      referenceStock: product.referenceStock,
    });

    const hasChanged =
      decayedViews !== product.viewsCount ||
      decayedPurchases !== product.purchasesCount ||
      pricing.currentPrice !== currentPriceNum ||
      pricing.trend !== product.trend;

    if (!hasChanged) {
      continue;
    }

    await prisma.product.update({
      where: { id: product.id },
      data: {
        viewsCount: decayedViews,
        purchasesCount: decayedPurchases,
        previousPrice: pricing.previousPrice,
        currentPrice: pricing.currentPrice,
        trend: pricing.trend,
      },
    });
  }
}

export function startPriceDecayjob(
  intervalMs = PRICE_DECAY_INTERVAL_MS,
): NodeJS.Timeout {
  const timer = setInterval(() => {
    void runPriceMarketDecay().catch((err) => {
      console.error("Erreur de mise à jour des prix :", err);
    });
  }, intervalMs);

  timer.unref();
  return timer;
}

export async function updateProduct(id: string, data: UpdateProductInput) {
  return prisma.product.update({
    where: { id },
    data: {
      name: data.name,
      currentPrice: data.currentPrice,
      basePrice: data.currentPrice,
      description: data.description,
      stockQuantity: data.stockQuantity,
      ...(data.imageUrl !== undefined && { imageUrl: data.imageUrl }),
    },
    select: {
      id: true,
      name: true,
      currentPrice: true,
      basePrice: true,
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
  imageUrl?: string | null;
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
      imageUrl: data.imageUrl,
      stockQuantity: data.stockQuantity,
      referenceStock: data.stockQuantity,
    },
  });
}

export async function getLatestProducts(limit = 6) {
  const latestProducts = await prisma.product.findMany({
    where: { isActive: true },
    orderBy: { createdAt: "desc" },
    take: limit,
    include: {
      _count: {
        select: { likes: true },
      },
    },
  });

  return latestProducts.map((product) => ({
    ...formatProductResponse(product),
    slug: product.slug,
    type: product.type,
    createdAt: product.createdAt,
    likesCount: product._count.likes,
  }));
}

export async function sortByCreatedAt(limit = 10) {
  const newestProducts = await prisma.product.findMany({
    where: { isActive: true },
    orderBy: { createdAt: "desc" },
    take: limit,
  });

  return newestProducts.map((product) => ({
    id: product.id,
    name: product.name,
    price: product.currentPrice,
    createdAt: product.createdAt,
  }));
}

export async function deleteProduct(id: string) {
  const deleted = await prisma.product.deleteMany({
    where: { id },
  });

  if (deleted.count === 0) {
    throw new AppError(404, "Produit introuvable.", "PRODUCT_NOT_FOUND");
  }
}
