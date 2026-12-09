import { apiRequest } from './client';
import type { PriceTrend, Product, ProductPage, ProductUpdate } from '../types/product';
import { trendsSinceLastChange } from '../utils/priceHistory';

/** Format renvoyé par GET /products (clés en français côté backend). */
interface ProductListResponse {
  data: {
    productId: string;
    nom: string;
    prix: number | string;
    trend?: string | null;
    previousPrice?: number | string | null;
    likesCount?: number | null;
  }[];
  totalPage: number;
}

interface ProductResponse {
  id?: string;
  name: string;
  currentPrice: number | string;
  previousPrice?: number | string | null;
  trend?: string | null;
  description: string | null;
  imageUrl: string | null;
  stockQuantity: number;
}

/**
 * Tendance du prix : celle du backend (`up`/`down`/`flat`, en minuscules ou majuscules),
 * sinon déduite de l'ancien prix s'il est connu.
 */
function toPriceTrend(trend: unknown, currentPrice: number, previousPrice: unknown): PriceTrend | null {
  const normalized = typeof trend === 'string' ? trend.toLowerCase() : '';
  if (normalized === 'up' || normalized === 'down' || normalized === 'flat') return normalized;

  if (previousPrice === null || previousPrice === undefined || previousPrice === '') return null;
  const previous = Number(previousPrice);
  if (!Number.isFinite(previous)) return null;
  if (currentPrice > previous) return 'up';
  if (currentPrice < previous) return 'down';
  return 'flat';
}

function toProduct(data: ProductResponse, productId: string): Product {
  const currentPrice = Number(data.currentPrice);
  const previousPrice =
    data.previousPrice === null || data.previousPrice === undefined ? null : Number(data.previousPrice);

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

export async function getProducts(page: number): Promise<ProductPage> {
  const response = await apiRequest<ProductListResponse>(`/products?page=${page}`, {
    errorMessages: { 500: 'Impossible de charger les produits.' },
  });
  const products = response.data.map((item) => {
    const price = Number(item.prix);
    return {
      id: item.productId,
      name: item.nom,
      price,
      trend: toPriceTrend(item.trend, price, item.previousPrice),
      likes: typeof item.likesCount === 'number' ? item.likesCount : null,
    };
  });

  // Tant que le backend n'envoie pas `trend` dans la liste, on compare avec le dernier prix différent vu dans ce navigateur.
  const localTrends = trendsSinceLastChange(products);

  return {
    products: products.map((product) => ({ ...product, trend: product.trend ?? localTrends.get(product.id) ?? 'flat' })),
    totalPages: response.totalPage,
  };
}

export async function getProduct(productId: string): Promise<Product> {
  const response = await apiRequest<ProductResponse | { product: ProductResponse }>(
    `/products/${encodeURIComponent(productId)}`,
    { errorMessages: { 404: 'Produit introuvable.' } },
  );
  return toProduct('product' in response ? response.product : response, productId);
}

export function updateProduct(productId: string, update: ProductUpdate): Promise<unknown> {
  return apiRequest(`/products/${encodeURIComponent(productId)}`, {
    method: 'PUT',
    body: update,
    errorMessages: { 400: 'Les informations du produit sont invalides.' },
  });
}

export interface ProductCreate {
  name: string;
  currentPrice: number;
  stockQuantity: number;
  description: string | null;
  type: "ALIMENTAIRE" | "EQUIPEMENT" | "AUTRE";
}

export async function createProduct(data: ProductCreate) {
  return apiRequest("/products", {
    method: "POST",
    body: data,
  });
}
