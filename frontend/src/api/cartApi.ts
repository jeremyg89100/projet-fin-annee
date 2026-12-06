import { apiRequest } from './client';
import type { CartItem, CartTotals } from '../types/cart';

/** Format renvoyé par les routes /cart (clés en français côté backend). */
interface CartItemResponse {
  productId: string;
  nom: string;
  imageUrl: string | null;
  prix: number | string;
  quantite: number;
  isActive: boolean;
}

interface CartResponse {
  cart: { items: CartItemResponse[] };
}

function toCartItems(response: CartResponse): CartItem[] {
  return response.cart.items.map((item) => ({
    productId: item.productId,
    name: item.nom,
    imageUrl: item.imageUrl,
    price: Number(item.prix),
    quantity: item.quantite,
    isActive: item.isActive,
  }));
}

export async function getCartItems(): Promise<CartItem[]> {
  return toCartItems(await apiRequest<CartResponse>('/cart/items'));
}

export function addCartItem(productId: string, quantity: number): Promise<unknown> {
  return apiRequest('/cart/items', {
    method: 'POST',
    body: { productId, quantity },
    errorMessages: { 401: 'Tu dois être connecté pour ajouter un produit au panier.' },
  });
}

export async function updateCartItemQuantity(productId: string, quantity: number): Promise<CartItem[]> {
  return toCartItems(
    await apiRequest<CartResponse>(`/cart/items/${encodeURIComponent(productId)}`, {
      method: 'PATCH',
      body: { quantity },
    }),
  );
}

export async function removeCartItem(productId: string): Promise<CartItem[]> {
  return toCartItems(
    await apiRequest<CartResponse>(`/cart/items/${encodeURIComponent(productId)}`, { method: 'DELETE' }),
  );
}

export async function calculateCartTotals(items: CartItem[], promoCode?: string): Promise<CartTotals> {
  const { cart } = await apiRequest<{ cart: CartTotals }>('/cart/calculate', {
    method: 'POST',
    body: {
      items: items.map(({ productId, quantity }) => ({ productId, quantity })),
      promoCode: promoCode || undefined,
    },
  });
  return cart;
}
