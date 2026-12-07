import { apiRequest } from './client';
import type { AdminOrder, AdminOrdersResponse } from '../types/admin';

interface ApiAdminOrder {
  orderId: string;
  order: string;
  client?: string;
  prix: number | string;
}

interface ApiAdminOrdersResponse {
  data: ApiAdminOrder[];
  page: number;
  limit: number;
  total: number;
  totalPage: number;
}

function toAdminOrder(item: ApiAdminOrder): AdminOrder {
  return {
    id: item.orderId,
    orderNumber: item.order,
    clientLabel: item.client?.trim() || `Commande ${item.order}`,
    price: Number(item.prix),
  };
}

export async function fetchAdminOrders(page = 1): Promise<AdminOrdersResponse> {
  const safePage = Math.max(1, Math.floor(page) || 1);
  const query = new URLSearchParams({ page: String(safePage) });

  const res = await apiRequest<ApiAdminOrdersResponse>(`/admin/orders?${query}`, {
    errorMessages: {
      401: 'Session expirée. Veuillez vous reconnecter.',
      403: 'Accès refusé : droits administrateur requis.',
      500: 'Erreur interne lors de la récupération des commandes.',
    },
  });

  return {
    orders: res.data.map(toAdminOrder),
    currentPage: res.page,
    totalPages: Math.max(1, res.totalPage),
    total: res.total,
  };
}