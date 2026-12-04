const API_URL = "/api/v1/products";

import { authHeaders } from '../services/session';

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

// Récupérer tous les produits
export async function getProducts(): Promise<Product[]> {
  const response = await fetch(API_URL);

  if (!response.ok) {
    throw new Error("Impossible de récupérer les produits.");
  }

  const data: ProductsResponse = await response.json();

  return data.products;
}

// Récupérer un produit par son slug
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

// Récupérer un produit par son ID
export async function getProductById(
  productId: string
): Promise<Product> {
  const response = await fetch(
    `${API_URL}/${encodeURIComponent(productId)}`
  );

  if (!response.ok) {
    throw new Error(
      response.status === 404
        ? "Produit introuvable."
        : "Impossible de récupérer le produit."
    );
  }

  const data = await response.json();

  // Compatible avec une réponse { product: ... }
  // ou avec un produit directement renvoyé par l'API.
  return data.product ?? data;
}

// Modifier un produit
export async function updateProduct(
  productId: string,
  produit: {
    name: string;
    currentPrice: number;
    description: string | null;
    stockQuantity: number;
    imageUrl: string | null;
  }
): Promise<void> {
  const response = await fetch(
    `${API_URL}/${encodeURIComponent(productId)}`,
    {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        ...authHeaders(),
      },
      body: JSON.stringify(produit),
    }
  );

  if (!response.ok) {
    const result = await response.json().catch(() => null);

    throw new Error(
      result?.error || "Impossible de modifier le produit."
    );
  }
}