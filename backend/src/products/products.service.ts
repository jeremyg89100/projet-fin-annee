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

function roundToTwoDecimals(value: number): number {
  return Math.round(value * 100) / 100;
}

export function computeNextPrice(
  params: ComputeNextPriceParams,
): PricingResult {
  const safeRefStock = Math.max(1, params.referenceStock);

  const demande = params.viewsCount * 0.05 + params.purchasesCount * 0.5;
  const ecartStock = (params.stockQuantity - safeRefStock) / safeRefStock;

  const multiplicateur = 1 + demande * 0.02 - ecartStock * 0.15;
  const prixBrut = params.currentPrice * multiplicateur;

  const prixMin = Math.max(
    ABSOLUTE_MIN_PRICE,
    params.basePrice * MIN_PRICE_FACTOR,
  );
  const prixMax = Math.max(prixMin, params.basePrice * MAX_PRICE_FACTOR);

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
  const usedFields = new Set<"price" | "new">();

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

  const nextViews = product.viewsCount + 1;

  const pricing = computeNextPrice({
    basePrice: Number(product.basePrice),
    currentPrice: Number(product.currentPrice),
    viewsCount: nextViews,
    purchasesCount: product.purchasesCount,
    stockQuantity: product.stockQuantity,
    referenceStock: product.referenceStock,
  });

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

export async function runPriceMarketDecay() {
  const products = await prisma.product.findMany({ where: { isActive: true } });

  for (const product of products) {
    const decayedViews = Math.floor(product.viewsCount * 0.8);
    const decayedPurchases = Math.floor(product.purchasesCount * 0.8);

    const pricing = computeNextPrice({
      basePrice: Number(product.basePrice),
      currentPrice: Number(product.currentPrice),
      viewsCount: decayedViews,
      purchasesCount: decayedPurchases,
      stockQuantity: product.stockQuantity,
      referenceStock: product.referenceStock,
    });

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

export function startPriceDecayjob(intervalMs = 60_000): NodeJS.Timeout {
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
