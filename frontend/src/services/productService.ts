
const API_URL = "/api/v1/products";

export interface Product {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  type: "ALIMENTAIRE" | "EQUIPEMENT" | "AUTRE";
  imageUrl: string | null;
  stockQuantity: number;
  basePrice: string | number;
  currentPrice: string | number;
  previousPrice: string | number | null;
  isActive: boolean;
}

interface ProductsResponse {
  success: boolean;
  count: number;
  products: Product[];
}

interface ProductResponse {
  success: boolean;
  product: Product;
}

export async function getProducts(): Promise<Product[]> {
  const response = await fetch(API_URL);

  if (!response.ok) {
    throw new Error("Impossible de récupérer les produits.");
  }

  const data: ProductsResponse = await response.json();

  return data.products;
}

export async function getProductBySlug(
  slug: string
): Promise<Product> {
  const response = await fetch(
    `${API_URL}/${encodeURIComponent(slug)}`
  );

  if (!response.ok) {
    throw new Error("Produit introuvable.");
  }

  const data: ProductResponse = await response.json();

  return data.product;
}
