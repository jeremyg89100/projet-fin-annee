import { useState } from 'react';
import { toggleProductLike } from '../api/likeApi';
import type { ProductPage } from '../types/product';
import { getErrorMessage } from '../utils/errors';

interface UseProductLikesOptions {
  setProductPage: (update: (current: ProductPage | null) => ProductPage | null) => void;
  onUnauthorized?: (error: unknown) => boolean;
}

export function useProductLikes({ setProductPage, onUnauthorized }: UseProductLikesOptions) {
  const [pendingProductId, setPendingProductId] = useState<string | null>(null);
  const [likeError, setLikeError] = useState<string | null>(null);

  const toggleLike = async (productId: string) => {
    if (pendingProductId) return;

    setLikeError(null);
    setPendingProductId(productId);

    try {
      const updatedLike = await toggleProductLike(productId);

      setProductPage((currentPageData) => {
        if (!currentPageData) return currentPageData;

        return {
          ...currentPageData,
          products: currentPageData.products.map((product) =>
            product.id === productId
              ? {
                  ...product,
                  likesCount: updatedLike.likesCount,
                  liked: updatedLike.liked,
                }
              : product,
          ),
        };
      });
    } catch (error) {
      const wasRedirected = onUnauthorized?.(error) ?? false;
      if (!wasRedirected) {
        setLikeError(getErrorMessage(error, 'Impossible de mettre à jour le like.'));
      }
    } finally {
      setPendingProductId(null);
    }
  };

  return {
    pendingProductId,
    likeError,
    toggleLike,
  };
}