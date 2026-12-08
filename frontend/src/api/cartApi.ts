import { cartDatabase } from '../database/cartDatabase';
import type { CartItem, CartTotals } from '../types/cart';

export const fetchCartItems = async (): Promise<CartItem[]> => {
  return cartDatabase.cart.toArray();
};

export const addCartItem = async (item: CartItem): Promise<void> => {
  const existingItem = await cartDatabase.cart.get(item.productId);

  if (existingItem) {
    await cartDatabase.cart.update(item.productId, {
      quantity: existingItem.quantity + item.quantity,
    });
  } else {
    await cartDatabase.cart.add(item);
  }
};

export const updateCartItem = async (
  productId: string,
  quantity: number
): Promise<void> => {
  if (quantity <= 0) {
    await cartDatabase.cart.delete(productId);
    return;
  }

  await cartDatabase.cart.update(productId, { quantity });
};

export const removeCartItem = async (
  productId: string
): Promise<void> => {
  await cartDatabase.cart.delete(productId);
};

export const clearCart = async (): Promise<void> => {
  await cartDatabase.cart.clear();
};

export const calculateCartTotals = (
  items: CartItem[]
): CartTotals => {
  const activeItems = items.filter(item => item.isActive);

  const subtotalExclTax = activeItems.reduce(
    (total, item) => total + item.price * item.quantity,
    0
  );

  return {
    subtotalExclTax,
    totalVat: 0,
    discountAmount: 0,
    finalTotalInclTax: subtotalExclTax,
  };
};