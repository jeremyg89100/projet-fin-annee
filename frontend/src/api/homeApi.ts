import { apiRequest, isApiError } from "./client";
import { getProducts } from "./productApi";
import type { PriceTrend, ProductSummary } from "../types/product";

type RawProduct = Record<string, unknown>;

const LIST_KEYS = ["data", "products", "produits"];

/** Le backend peut renvoyer un tableau ou un objet qui le contient (`{ data: [...] }`…). */
function extractList(response: unknown): RawProduct[] {
  if (Array.isArray(response)) return response as RawProduct[];
  if (response && typeof response === "object") {
    const object = response as Record<string, unknown>;
    const key = LIST_KEYS.find((listKey) => Array.isArray(object[listKey]));
    if (key) return object[key] as RawProduct[];
  }
  return [];
}

const firstValue = (raw: RawProduct, keys: string[]): unknown =>
  keys.map((key) => raw[key]).find((value) => value != null);

function toTrend(value: unknown): PriceTrend | null {
  const trend = typeof value === "string" ? value.toLowerCase() : "";
  return trend === "up" || trend === "down" || trend === "flat" ? trend : null;
}

function toLikes(raw: RawProduct): number | null {
  const count = raw._count as Record<string, unknown> | undefined;
  const likes = firstValue(raw, ["likesCount", "likes"]) ?? count?.likes;
  return typeof likes === "number" ? likes : null;
}

function toProductSummary(raw: RawProduct): ProductSummary {
  const rawImage = firstValue(raw, ["imageUrl", "image"]);
  return {
    id: String(firstValue(raw, ["productId", "id"]) ?? ""),
    name: String(firstValue(raw, ["nom", "name"]) ?? "Produit"),
    price: Number(firstValue(raw, ["prix", "currentPrice", "price"]) ?? 0),
    trend: toTrend(raw.trend),
    likes: toLikes(raw),
    imageUrl: typeof rawImage === "string" ? rawImage : null,
  };
}

const LATEST_PRODUCTS_COUNT = 6;

/**
 * Les 6 produits les plus récents, affichés dans « Les nouveautés » de l'accueil (GET /home/produits).
 * Tant que cette route n'existe pas côté backend (404), on affiche les premiers produits du catalogue.
 */
export async function getLatestProducts(): Promise<ProductSummary[]> {
  try {
    const response = await apiRequest<unknown>("/home");
    return extractList(response)
      .map(toProductSummary)
      .filter((product) => product.id !== "")
      .slice(0, LATEST_PRODUCTS_COUNT);
  } catch (error) {
    if (!isApiError(error, 404)) throw error;
    const { products } = await getProducts(1);
    return products.slice(0, LATEST_PRODUCTS_COUNT);
  }
}
