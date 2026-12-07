import { apiRequest } from './client';
import type { Order, OrderSummary } from '../types/order';

interface ApiOrderItem {
  id?: string | number;
  productId?: string | number;
  name?: string;
  nom?: string;
  quantity?: number;
  quantite?: number;
  price?: number | string;
  prix?: number | string;
}

interface ApiUserOrderSummary {
  id?: string | number;
  orderId?: string | number;
  orderNumber?: string;
  total?: number | string;
  totalAmount?: number | string;
  prix?: number | string;
  status?: string;
  createdAt?: string;
}

interface ApiUserOrderDetail extends ApiUserOrderSummary {
  items?: ApiOrderItem[];
  produits?: ApiOrderItem[];
  paymentMethod?: string;
  moyenPaiement?: string;
  promoCode?: string | null;
  codePromo?: string | null;
  customer?: {
    firstName?: string;
    lastName?: string;
    prenom?: string;
    nom?: string;
  };
  client?: {
    firstName?: string;
    lastName?: string;
    prenom?: string;
    nom?: string;
  };
}

function extractOrderDetail(
  response: ApiUserOrderDetail | { order?: ApiUserOrderDetail } | null | undefined,
): ApiUserOrderDetail {
  if (response && typeof response === 'object' && 'order' in response && response.order) {
    return response.order;
  }
  return (response as ApiUserOrderDetail) ?? {};
}

function toOrderSummary(data: ApiUserOrderSummary): OrderSummary {
  const orderId = String(data.orderId ?? data.id ?? '');
  const rawTotal = data.total ?? data.totalAmount ?? data.prix ?? 0;

  return {
    id: orderId,
    orderNumber: data.orderNumber ?? orderId,
    total: Number(rawTotal),
    status: data.status ?? '',
    createdAt: data.createdAt ?? '',
  };
}

function toOrderDetail(data: ApiUserOrderDetail, fallbackOrderId: string): Order {
  const rawItems = data.items ?? data.produits ?? [];
  const rawCustomer = data.customer ?? data.client;
  const rawTotal = data.total ?? data.totalAmount ?? data.prix ?? 0;

  return {
    id: String(data.orderId ?? data.id ?? fallbackOrderId),
    orderNumber: data.orderNumber,
    items: rawItems.map((item, index) => ({
      id: item.productId ?? item.id ?? index,
      name: item.name ?? item.nom ?? 'Produit',
      quantity: Number(item.quantity ?? item.quantite ?? 1),
      price: Number(item.price ?? item.prix ?? 0),
    })),
    total: Number(rawTotal),
    paymentMethod: data.paymentMethod ?? data.moyenPaiement ?? '',
    promoCode: data.promoCode ?? data.codePromo ?? null,
    customer: {
      firstName: rawCustomer?.firstName ?? rawCustomer?.prenom ?? '',
      lastName: rawCustomer?.lastName ?? rawCustomer?.nom ?? '',
    },
    createdAt: data.createdAt ?? '',
  };
}

/** Récupère les commandes d'un utilisateur : GET /api/v1/orders/{userId} */
export async function getUserOrders(userId: string): Promise<OrderSummary[]> {
  const encodedUserId = encodeURIComponent(userId);
  const response = await apiRequest<
    ApiUserOrderSummary[] | { orders?: ApiUserOrderSummary[]; data?: ApiUserOrderSummary[] }
  >(`/orders/${encodedUserId}`, {
    errorMessages: {
      401: 'Session expirée. Veuillez vous reconnecter.',
      403: 'Accès refusé à ces commandes.',
      404: 'Utilisateur ou commandes introuvables.',
    },
  });

  const list = Array.isArray(response)
    ? response
    : response.orders ?? response.data ?? [];

  return list.map(toOrderSummary);
}

/** Récupère une commande spécifique de l'utilisateur : GET /api/v1/orders/{userId}/order/{orderId} */
export async function getUserOrderById(userId: string, orderId: string): Promise<Order> {
  const encodedUserId = encodeURIComponent(userId);
  const encodedOrderId = encodeURIComponent(orderId);

  const response = await apiRequest<ApiUserOrderDetail | { order: ApiUserOrderDetail }>(
    `/orders/${encodedUserId}/order/${encodedOrderId}`,
    {
      errorMessages: {
        401: 'Session expirée. Veuillez vous reconnecter.',
        403: 'Accès refusé à cette commande.',
        404: 'Commande introuvable.',
      },
    },
  );

  return toOrderDetail(extractOrderDetail(response), orderId);
}

/** Récupère une commande par son identifiant : GET /api/v1/orders/{orderId} */
export async function getOrder(orderId: string | number): Promise<Order> {
  const encodedOrderId = encodeURIComponent(String(orderId));

  const response = await apiRequest<ApiUserOrderDetail | { order: ApiUserOrderDetail }>(
    `/orders/${encodedOrderId}`,
    {
      errorMessages: {
        401: 'Session expirée. Veuillez vous reconnecter.',
        403: 'Accès refusé à cette commande.',
        404: 'Commande introuvable.',
      },
    },
  );

  return toOrderDetail(extractOrderDetail(response), String(orderId));
}