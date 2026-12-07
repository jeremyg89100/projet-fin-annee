import { getUserOrders } from '../api/orderApi';
import type { OrderSummary } from '../types/order';
import { useAsyncData } from './useAsyncData';

export function useUserOrders(userId: string | undefined) {
  const { data, error, isLoading } = useAsyncData<OrderSummary[]>(
    () => {
      if (!userId) return Promise.resolve([]);
      return getUserOrders(userId);
    },
    [userId],
  );

  return {
    orders: data ?? [],
    isLoading,
    error,
  };
}