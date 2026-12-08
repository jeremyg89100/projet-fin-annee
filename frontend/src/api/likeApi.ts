import { apiRequest } from './client';

export interface LikeResult {
  liked: boolean;
  likesCount: number;
}

/** Ajoute ou retire le like de l'utilisateur connecté sur un produit. */
export function toggleProductLike(productId: string): Promise<LikeResult> {
  return apiRequest<LikeResult>(`/products/${encodeURIComponent(productId)}/like`, {
    method: 'POST',
    errorMessages: {
      401: 'Connecte-toi pour aimer un produit.',
      404: 'Produit introuvable.',
    },
  });
}
