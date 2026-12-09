import { apiRequest } from "./client";
import type {
  ApiUserOrderDetail,
  ApiUserOrderSummary,
  Order,
  OrderSummary,
} from "../types/order";

function extractOrderDetail(
  response:
    | ApiUserOrderDetail
    | { order?: ApiUserOrderDetail }
    | null
    | undefined,
): ApiUserOrderDetail {
  if (
    response &&
    typeof response === "object" &&
    "order" in response &&
    response.order
  ) {
    return response.order;
  }
  return (response as ApiUserOrderDetail) ?? {};
}

function toOrderSummary(data: ApiUserOrderSummary): OrderSummary {
  const orderId = String(data.orderId ?? data.id ?? "");
  const rawTotal = data.total ?? data.totalAmount ?? data.prix ?? 0;

  return {
    id: orderId,
    orderNumber: data.orderNumber ?? orderId,
    total: Number(rawTotal),
    status: data.status ?? "",
    createdAt: data.createdAt ?? "",
  };
}

function toOrderDetail(
  data: ApiUserOrderDetail,
  fallbackOrderId: string,
): Order {
  const rawItems = data.items ?? data.produits ?? [];
  const rawCustomer = data.customer ?? data.client;
  const rawTotal = data.total ?? data.totalAmount ?? data.prix ?? 0;

  const [fallbackFirstName = "", ...fallbackLastNameParts] = (
    data.customerName ?? ""
  )
    .trim()
    .split(/\s+/);

  return {
    id: String(data.orderId ?? data.id ?? fallbackOrderId),
    orderNumber: data.orderNumber,
    userId: data.userId,
    status: data.status ?? "",
    items: rawItems.map((item, index) => ({
      id: item.productId ?? item.id ?? index,
      name: item.productName ?? item.name ?? item.nom ?? "Produit",
      quantity: Number(item.quantity ?? item.quantite ?? 1),
      price: Number(item.unitPrice ?? item.price ?? item.prix ?? 0),
    })),
    total: Number(rawTotal),
    paymentMethod:
      data.paymentMethod ?? data.moyenPaiement ?? "Carte bancaire (Stripe)",
    promoCode: data.discountCode ?? data.promoCode ?? data.codePromo ?? null,
    customer: {
      firstName:
        rawCustomer?.firstName ?? rawCustomer?.prenom ?? fallbackFirstName,
      lastName:
        rawCustomer?.lastName ??
        rawCustomer?.nom ??
        fallbackLastNameParts.join(" "),
    },
    createdAt: data.createdAt ?? "",
  };
}

/** Récupère les commandes d'un utilisateur : GET /api/v1/orders/{userId} */
export async function getUserOrders(
  _userId?: string,
  page = 1,
): Promise<OrderSummary[]> {
  const safePage = Math.max(1, Math.floor(page) || 1);
  const response = await apiRequest<
    | ApiUserOrderSummary[]
    | {
        order?: ApiUserOrderSummary[];
        orders?: ApiUserOrderSummary[];
        data?: ApiUserOrderSummary[];
      }
  >(`/orders?page=${safePage}`, {
    errorMessages: {
      401: "Session expirée. Veuillez vous reconnecter.",
      403: "Accès refusé à ces commandes.",
    },
  });

  const list = Array.isArray(response)
    ? response
    : (response.order ?? response.orders ?? response.data ?? []);

  return list.map(toOrderSummary);
}

/** Récupère une commande spécifique de l'utilisateur : GET /api/v1/orders/{orderId} */
export async function getUserOrderById(
  _userId: string,
  orderId: string,
): Promise<Order> {
  return getOrder(orderId);
}

/** Récupère une commande par son identifiant : GET /api/v1/orders/{orderId} */
export async function getOrder(orderId: string | number): Promise<Order> {
  const encodedOrderId = encodeURIComponent(String(orderId));

  const response = await apiRequest<
    ApiUserOrderDetail | { order: ApiUserOrderDetail }
  >(`/orders/${encodedOrderId}`, {
    errorMessages: {
      401: "Session expirée. Veuillez vous reconnecter.",
      403: "Accès refusé à cette commande.",
      404: "Commande introuvable.",
    },
  });

  return toOrderDetail(extractOrderDetail(response), String(orderId));
}

export interface PromoCodePreview {
  code: string;
  type: "PERCENTAGE" | "FIXED_AMOUNT";
  amount: number;
}

export async function validatePromoCode(
  code: string,
): Promise<PromoCodePreview> {
  const response = await apiRequest<{ discount: PromoCodePreview }>(
    `/orders/promo-code/${encodeURIComponent(code.trim())}`,
    {
      errorMessages: {
        400: "Code promo invalide ou expiré.",
      },
    },
  );
  return response.discount;
}
