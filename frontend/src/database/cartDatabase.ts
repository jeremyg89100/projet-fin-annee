import Dexie, { type Table } from 'dexie';
import type { CartItem } from '../types/cart';

class CartDatabase extends Dexie {
  cart!: Table<CartItem, string>;

  constructor() {
    super('BoutiqueDatabase');

    this.version(1).stores({
      cart: 'productId',
    });
  }
}

export const cartDatabase = new CartDatabase();
