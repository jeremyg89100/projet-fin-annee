export interface ProductSummary {
  id: string;
  name: string;
  price: number;
}

export interface ProductPage {
  products: ProductSummary[];
  totalPages: number;
}

export interface Product {
  name: string;
  currentPrice: number;
  description: string | null;
  imageUrl: string | null;
  stockQuantity: number;
}

export type ProductUpdate = Product;
