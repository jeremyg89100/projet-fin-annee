import { getUserOrderById } from '../api/orderApi';
import type { Order } from '../types/order';
import { useAsyncData } from './useAsyncData';

export function useUserOrder(userId: string | undefined, orderId: string | undefined) {
  const { data, error, isLoading } = useAsyncData<Order | null>(
    () => {
      if (!userId || !orderId) return Promise.resolve(null);
      return getUserOrderById(userId, orderId);
    },
    [userId, orderId],
  );

  return {
    order: data,
    isLoading,
    error,
  };
}