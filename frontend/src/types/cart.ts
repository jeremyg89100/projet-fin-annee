export interface CartItem {
  productId: string;
  name: string;
  imageUrl: string | null;
  price: number;
  quantity: number;
  isActive: boolean;
  /** Stock du produit au moment de l'ajout ; absent pour les articles ajoutés avant cette version. */
  stock?: number;
}

export interface CartTotals {
  subtotalExclTax?: number;
  totalVat?: number;
  discountAmount?: number;
  finalTotalInclTax?: number;
}
