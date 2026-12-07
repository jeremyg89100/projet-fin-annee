
import { cartDatabase } from '../database/cartDatabase';
import type { CartItem } from '../types/cart';

export async function getCartItems(): Promise<CartItem[]> {
  return cartDatabase.cart.toArray();
}

export async function addCartItem(item: CartItem): Promise<void> {
  const existingItem = await cartDatabase.cart.get(item.productId);

  if (existingItem) {
    await cartDatabase.cart.update(item.productId, {
      quantity: existingItem.quantity + item.quantity,
    });
  } else {
    await cartDatabase.cart.add(item);
  }
}

export async function updateCartItemQuantity(
  productId: string,
  quantity: number,
): Promise<void> {
  if (!Number.isInteger(quantity) || quantity < 1) {
    throw new Error('La quantité doit être un entier supérieur à zéro.');
  }

  await cartDatabase.cart.update(productId, { quantity });
}

export async function removeCartItem(productId: string): Promise<void> {
  await cartDatabase.cart.delete(productId);
}

export async function clearCart(): Promise<void> {
  await cartDatabase.cart.clear();
}
