import { cartDatabase } from '../database/cartDatabase';
import type { CartItem, CartTotals } from '../types/cart';

/** Erreur levée quand une quantité dépasserait le stock du produit. */
export class CartStockError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'CartStockError';
  }
}

export const fetchCartItems = async (): Promise<CartItem[]> => {
  return cartDatabase.cart.toArray();
};

/** Quantité de ce produit déjà présente dans le panier (0 s'il n'y est pas). */
export const getCartQuantity = async (productId: string): Promise<number> => {
  const item = await cartDatabase.cart.get(productId);
  return item?.quantity ?? 0;
};

export const addCartItem = async (item: CartItem): Promise<void> => {
  const existingItem = await cartDatabase.cart.get(item.productId);
  const alreadyInCart = existingItem?.quantity ?? 0;
  const stock = item.stock ?? existingItem?.stock;

  if (stock !== undefined && alreadyInCart + item.quantity > stock) {
    const remaining = Math.max(0, stock - alreadyInCart);
    throw new CartStockError(
      remaining === 0
        ? `Tu as déjà tout le stock disponible (${stock}) dans ton panier.`
        : `Tu en as déjà ${alreadyInCart} dans ton panier : tu peux en ajouter ${remaining} au maximum.`,
    );
  }

  if (existingItem) {
    await cartDatabase.cart.update(item.productId, {
      quantity: alreadyInCart + item.quantity,
      price: item.price,
      ...(stock !== undefined && { stock }),
    });
  } else {
    await cartDatabase.cart.add(item);
  }
};

export const updateCartItem = async (productId: string, quantity: number): Promise<void> => {
  if (quantity <= 0) {
    await cartDatabase.cart.delete(productId);
    return;
  }

  const existingItem = await cartDatabase.cart.get(productId);
  if (existingItem?.stock !== undefined && quantity > existingItem.stock) {
    throw new CartStockError(`Stock maximum atteint : ${existingItem.stock} disponible(s).`);
  }

  await cartDatabase.cart.update(productId, { quantity });
};

export const removeCartItem = async (productId: string): Promise<void> => {
  await cartDatabase.cart.delete(productId);
};

export const clearCart = async (): Promise<void> => {
  await cartDatabase.cart.clear();
};

export const calculateCartTotals = (items: CartItem[]): CartTotals => {
  const activeItems = items.filter((item) => item.isActive);

  const subtotalExclTax = activeItems.reduce((total, item) => total + item.price * item.quantity, 0);

  return {
    subtotalExclTax,
    totalVat: 0,
    discountAmount: 0,
    finalTotalInclTax: subtotalExclTax,
  };
};
