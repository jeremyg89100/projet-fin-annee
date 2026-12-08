import { apiRequest } from './client';
import type { ToggleLikeResponse } from '../types/like';

export function toggleProductLike(productId: string): Promise<ToggleLikeResponse> {
  return apiRequest<ToggleLikeResponse>(`/products/${encodeURIComponent(productId)}/like`, {
    method: 'POST',
    errorMessages: {
      400: 'Identifiant produit invalide.',
      401: 'Tu dois être connecté pour liker un produit.',
      404: 'Produit introuvable.',
    },
  });
}