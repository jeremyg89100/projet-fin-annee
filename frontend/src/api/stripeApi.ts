import { API_BASE_URL, ApiError, apiRequest } from "./client";
import { clearToken, getToken } from "./tokenStorage";
import type { CartItem } from "../types/cart";

export interface CheckoutResponse {
  orderId: string;
  orderNumber: string;
  sessionId: string;
  url: string;
}

export interface VerifiedOrderItem {
  id: string;
  productId: string | null;
  productName: string;
  quantity: number;
  unitPrice: number;
}

export interface VerifiedOrder {
  id: string;
  userId: string;
  orderNumber: string;
  status: "PENDING" | "PAID" | "CANCELLED" | "PAYMENT_FAILED" | "REFUNDED";
  subtotalAmount: number;
  discountAmount: number;
  totalAmount: number;
  discountCode: string | null;
  currency: string;
  createdAt: string;
  items: VerifiedOrderItem[];
}

export interface VerifyCheckoutSessionResponse {
  paymentStatus: string;
  order: VerifiedOrder;
}

export interface CancelOrderResponse {
  orderId: string;
  orderNumber: string;
  status: string;
}

export async function createCartCheckout(
  items: CartItem[],
  promoCode?: string,
): Promise<CheckoutResponse> {
  const cleanPromoCode = promoCode?.trim();

  const res = await apiRequest<{
    order: { id: string; orderNumber: string };
    checkoutUrl: string;
    sessionId?: string;
  }>("/orders", {
    method: "POST",
    body: {
      items: items.map(({ productId, quantity }) => ({ productId, quantity })),
      ...(cleanPromoCode ? { discountCode: cleanPromoCode } : {}),
    },
    errorMessages: {
      401: "Tu dois être connecté pour passer commande.",
      403: "Ton compte ne peut pas passer commande.",
      409: "Un ou plusieurs articles de ton panier ne sont plus disponibles en quantité suffisante.",
      502: "Impossible de contacter Stripe pour le moment. Réessaie dans un instant.",
      503: "Le service de paiement Stripe n'est pas configuré sur le serveur.",
    },
  });

  return {
    orderId: res.order.id,
    orderNumber: res.order.orderNumber,
    sessionId: res.sessionId ?? "",
    url: res.checkoutUrl,
  };
}

export function verifyCheckoutSession(
  sessionId: string,
): Promise<VerifyCheckoutSessionResponse> {
  return apiRequest<VerifyCheckoutSessionResponse>(
    `/stripe/session/${encodeURIComponent(sessionId)}`,
    {
      errorMessages: {
        401: "Connecte-toi pour consulter la confirmation de ta commande.",
        403: "Tu n'as pas accès à cette commande.",
        404: "Session de paiement introuvable.",
      },
    },
  );
}

export async function cancelPendingOrder(
  orderId: string,
): Promise<CancelOrderResponse> {
  const res = await apiRequest<{
    order: { id: string; orderNumber: string; status: string };
  }>(`/orders/${encodeURIComponent(orderId)}/cancel`, {
    method: "POST",
    errorMessages: {
      401: "Connecte-toi pour annuler cette commande.",
      403: "Tu n'as pas accès à cette commande.",
      404: "Commande introuvable.",
    },
  });

  return {
    orderId: res.order.id,
    orderNumber: res.order.orderNumber,
    status: res.order.status,
  };
}

export async function downloadOrderInvoicePdf(
  userId: string,
  orderId: string,
  orderNumber: string,
): Promise<void> {
  const token = getToken();
  if (!token) {
    throw new ApiError(
      "Tu dois être connecté pour télécharger ta facture.",
      401,
    );
  }

  const response = await fetch(
    `${API_BASE_URL}/invoices/${encodeURIComponent(userId)}/invoice/${encodeURIComponent(orderId)}/download`,
    {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    },
  );

  if (response.status === 401) {
    clearToken();
    throw new ApiError(
      "Ta session a expiré. Reconnecte-toi pour télécharger ta facture.",
      401,
    );
  }

  if (!response.ok) {
    throw new ApiError(
      "Impossible de télécharger la facture PDF pour le moment.",
      response.status,
    );
  }

  const blob = await response.blob();
  const downloadUrl = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = downloadUrl;
  link.download = `facture-${orderNumber}.pdf`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(downloadUrl);
}
