export interface CartItem {
  productId: string;
  name: string;
  imageUrl: string | null;
  price: number;
  quantity: number;
  isActive: boolean;
}

export interface CartTotals {
  subtotalExclTax?: number;
  totalVat?: number;
  discountAmount?: number;
  finalTotalInclTax?: number;
}
