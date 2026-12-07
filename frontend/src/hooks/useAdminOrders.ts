import { fetchAdminOrders } from '../api/adminOrdersApi';
import type { AdminOrdersResponse } from '../types/admin';
import { useAsyncData } from './useAsyncData';

export function useAdminOrders(page: number) {
  const { data, error, isLoading } = useAsyncData<AdminOrdersResponse>(
    () => fetchAdminOrders(page),
    [page],
  );

  return {
    orders: data?.orders ?? [],
    totalPages: data?.totalPages ?? 1,
    isLoading,
    error,
  };
}