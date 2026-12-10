import { apiRequest } from "./client";
import type {
  PriceTrend,
  Product,
  ProductCreate,
  ProductListResponse,
  ProductPage,
  ProductResponse,
  ProductSort,
  ProductUpdate,
} from "../types/product";
import { trendsSinceLastChange } from "../utils/priceHistory";

function toPriceTrend(
  trend: unknown,
  currentPrice: number,
  previousPrice: unknown,
): PriceTrend | null {
  const normalized = typeof trend === "string" ? trend.toLowerCase() : "";
  if (normalized === "up" || normalized === "down" || normalized === "flat")
    return normalized;

  if (
    previousPrice === null ||
    previousPrice === undefined ||
    previousPrice === ""
  )
    return null;
  const previous = Number(previousPrice);
  if (!Number.isFinite(previous)) return null;
  if (currentPrice > previous) return "up";
  if (currentPrice < previous) return "down";
  return "flat";
}

function toProduct(data: ProductResponse, productId: string): Product {
  const currentPrice = Number(data.currentPrice);
  const previousPrice =
    data.previousPrice === null || data.previousPrice === undefined
      ? null
      : Number(data.previousPrice);

  return {
    id: data.id ?? productId,
    name: data.name,
    currentPrice,
    previousPrice,
    trend: toPriceTrend(data.trend, currentPrice, data.previousPrice),
    description: data.description,
    imageUrl: data.imageUrl,
    stockQuantity: data.stockQuantity,
  };
}

export async function getProducts(
  page: number,
  sort?: ProductSort,
): Promise<ProductPage> {
  const queryParams = new URLSearchParams();
  queryParams.set("page", String(page));
  if (sort) {
    queryParams.set("sort", sort);
  }

  const response = await apiRequest<ProductListResponse>(
    `/products?${queryParams.toString()}`,
    {
      errorMessages: { 500: "Impossible de charger les produits." },
    },
  );

  const products = response.data.map((item) => {
    const price = Number(item.prix);
    return {
      id: item.productId,
      name: item.nom,
      price,
      trend: toPriceTrend(item.trend, price, item.previousPrice),
      likes: typeof item.likesCount === "number" ? item.likesCount : null,
      imageUrl: item.imageUrl ?? null,
    };
  });

  const localTrends = trendsSinceLastChange(products);

  return {
    products: products.map((product) => ({
      ...product,
      trend: product.trend ?? localTrends.get(product.id) ?? "flat",
    })),
    totalPages: response.totalPage,
  };
}

export async function getProduct(productId: string): Promise<Product> {
  const response = await apiRequest<
    ProductResponse | { product: ProductResponse }
  >(`/products/${encodeURIComponent(productId)}`, {
    errorMessages: { 404: "Produit introuvable." },
  });
  return toProduct(
    "product" in response ? response.product : response,
    productId,
  );
}

export function updateProduct(
  productId: string,
  update: ProductUpdate,
): Promise<unknown> {
  return apiRequest(`/products/${encodeURIComponent(productId)}`, {
    method: "PUT",
    body: update,
    errorMessages: { 400: "Les informations du produit sont invalides." },
  });
}

export function createProduct(data: ProductCreate) {
  return apiRequest("/products", {
    method: "POST",
    body: data,
  });
}

export async function uploadProductImage(file: File): Promise<string> {
  const body = new FormData();
  body.append("image", file);

  const response = await apiRequest<{ imageUrl: string }>("/products/image", {
    method: "POST",
    body,
    errorMessages: {
      400: "L'image est invalide (JPG, PNG ou WebP, 5 Mo max).",
      413: "L'image est trop volumineuse.",
    },
  });
  return response.imageUrl;
}
export async function deleteProduct(productId: string): Promise<void> {
  await apiRequest<void>(`/products/${encodeURIComponent(productId)}`, {
    method: "DELETE",
    errorMessages: {
      400: "Identifiant du produit invalide.",
      401: "Tu dois être connecté pour supprimer ce produit.",
      403: "Tu n'as pas les droits pour supprimer ce produit.",
      404: "Produit introuvable.",
      500: "Impossible de supprimer le produit.",
    },
  });
}
