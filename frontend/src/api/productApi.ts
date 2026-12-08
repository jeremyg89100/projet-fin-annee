import { apiRequest } from './client';
import type {
  Product,
  ProductListResponse,
  ProductPage,
  ProductResponse,
  ProductUpdate,
} from '../types/product';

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
    products: response.data.map((item) => ({
      id: item.productId,
      name: item.nom,
      price: Number(item.prix),
      likesCount: Number(item.likesCount ?? 0),
      liked: item.liked,
    })),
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