import { apiRequest } from './client';
import type { Product, ProductPage, ProductUpdate } from '../types/product';

/** Format renvoyé par GET /products (clés en français côté backend). */
interface ProductListResponse {
  data: { productId: string; nom: string; prix: number | string }[];
  totalPage: number;
}

interface ProductResponse {
  name: string;
  currentPrice: number | string;
  description: string | null;
  imageUrl: string | null;
  stockQuantity: number;
}

function toProduct(data: ProductResponse): Product {
  return {
    name: data.name,
    currentPrice: Number(data.currentPrice),
    description: data.description,
    imageUrl: data.imageUrl,
    stockQuantity: data.stockQuantity,
  };
}

export async function getProducts(page: number): Promise<ProductPage> {
  const response = await apiRequest<ProductListResponse>(`/products?page=${page}`, {
    errorMessages: { 500: 'Impossible de charger les produits.' },
  });
  return {
    products: response.data.map((item) => ({ id: item.productId, name: item.nom, price: Number(item.prix) })),
    totalPages: response.totalPage,
  };
}

export async function getProduct(productId: string): Promise<Product> {
  const response = await apiRequest<ProductResponse | { product: ProductResponse }>(
    `/products/${encodeURIComponent(productId)}`,
    { errorMessages: { 404: 'Produit introuvable.' } },
  );
  return toProduct('product' in response ? response.product : response);
}

export function updateProduct(productId: string, update: ProductUpdate): Promise<unknown> {
  return apiRequest(`/products/${encodeURIComponent(productId)}`, {
    method: 'PUT',
    body: update,
    errorMessages: { 400: 'Les informations du produit sont invalides.' },
  });
}
