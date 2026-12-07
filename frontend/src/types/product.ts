export interface ProductSummary {
  id: string;
  name: string;
  price: number;
  likesCount: number;
  liked?: boolean;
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

/** Format renvoyé par GET /products */
export interface ProductListResponse {
  data: {
    productId: string;
    nom: string;
    prix: number | string;
    likesCount?: number;
    liked?: boolean;
  }[];
  totalPage: number;
}

export interface ProductResponse {
  name: string;
  currentPrice: number | string;
  description: string | null;
  imageUrl: string | null;
  stockQuantity: number;
}