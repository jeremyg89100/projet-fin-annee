export type PriceTrend = "up" | "down" | "flat";

export type ProductSort = "" | "new" | "-new" | "price" | "-price" | "likes" | "-likes";

export type ProductType = "ALIMENTAIRE" | "EQUIPEMENT" | "AUTRE";

export interface ProductSummary {
  id: string;
  name: string;
  price: number;
  trend: PriceTrend | null;
  likes: number | null;
  imageUrl?: string | null;
}

export interface ProductPage {
  products: ProductSummary[];
  totalPages: number;
}

export interface Product {
  id: string;
  name: string;
  currentPrice: number;
  previousPrice: number | null;
  trend: PriceTrend | null;
  description: string | null;
  imageUrl: string | null;
  stockQuantity: number;
}

export type ProductUpdate = Omit<Product, "id" | "previousPrice" | "trend">;

export interface ProductCreate {
  name: string;
  currentPrice: number;
  stockQuantity: number;
  description: string | null;
  type: ProductType;
  imageUrl?: string | null;
}

export interface ProductListItemResponse {
  productId: string;
  nom: string;
  prix: number | string;
  trend?: string | null;
  previousPrice?: number | string | null;
  likesCount?: number | null;
  imageUrl?: string | null;
}

export interface ProductListResponse {
  data: ProductListItemResponse[];
  totalPage: number;
}

export interface ProductResponse {
  id?: string;
  name: string;
  currentPrice: number | string;
  previousPrice?: number | string | null;
  trend?: string | null;
  description: string | null;
  imageUrl: string | null;
  stockQuantity: number;
}
