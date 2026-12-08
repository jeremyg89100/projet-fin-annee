/** Évolution du prix depuis la dernière mise à jour. */
export type PriceTrend = 'up' | 'down' | 'flat';

export interface ProductSummary {
  id: string;
  name: string;
  price: number;
  /** `null` si le backend ne la renvoie pas encore dans la liste. */
  trend: PriceTrend | null;
  /** `null` si le backend ne renvoie pas le nombre de likes. */
  likes: number | null;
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

export type ProductUpdate = Omit<Product, 'id' | 'previousPrice' | 'trend'>;
