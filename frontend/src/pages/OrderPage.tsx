import { useState } from "react";
import { useLocation, useParams } from "react-router-dom";
import { getUserOrderById } from "../api/orderApi";
import { downloadOrderInvoicePdf } from "../api/stripeApi";
import { BackLink } from "../components/ui/BackLink";
import { useAsyncData } from "../hooks/useAsyncData";
import { useCurrentUser } from "../hooks/useCurrentUser";
import { useUnauthorizedRedirect } from "../hooks/useUnauthorizedRedirect";
import { PATHS } from "../routes/paths";
import { getErrorMessage } from "../utils/errors";
import { formatDate, formatPrice } from "../utils/format";
import "../styles/pages/order.css";

const STATUS_LABELS: Record<string, string> = {
  PAID: "Payée",
  PENDING: "En attente",
  CANCELLED: "Annulée",
  PAYMENT_FAILED: "Paiement échoué",
  REFUNDED: "Remboursée",
};

export function OrderPage() {
  const { orderId } = useParams<{ orderId: string }>();
  const { user, hasRole } = useCurrentUser();
  const location = useLocation();
  const fromAdmin =
    hasRole(["ADMIN"]) &&
    (location.state as { from?: string } | null)?.from === PATHS.adminOrders;
  const backTo = fromAdmin ? PATHS.adminOrders : PATHS.orders;
  const backLabel = fromAdmin
    ? "Retour aux commandes admin"
    : "Retour à mes commandes";
  const redirectIfUnauthorized = useUnauthorizedRedirect();

  const [isDownloading, setIsDownloading] = useState(false);
  const [downloadError, setDownloadError] = useState<string | null>(null);

  const userId = user?.id;
  const hasRequiredParams = Boolean(userId && orderId);

  const {
    data: order,
    error,
    isLoading,
  } = useAsyncData(async () => {
    if (!userId || !orderId) {
      throw new Error("Identifiant utilisateur ou commande manquant.");
    }
    try {
      return await getUserOrderById(userId, orderId);
    } catch (loadError) {
      redirectIfUnauthorized(loadError);
      throw loadError;
    }
  }, [userId, orderId]);

  const handleDownloadInvoice = async () => {
    if (!order || isDownloading) return;
    const ownerId = order.userId || userId;
    if (!ownerId) return;

    setDownloadError(null);
    setIsDownloading(true);
    try {
      await downloadOrderInvoicePdf(
        ownerId,
        order.id,
        order.orderNumber ?? order.id,
      );
    } catch (pdfError) {
      setDownloadError(
        getErrorMessage(pdfError, "Impossible de télécharger la facture PDF."),
      );
    } finally {
      setIsDownloading(false);
    }
  };

  if (!hasRequiredParams) {
    return (
      <main className="contenu-page commande-page">
        <div className="commande-shell">
          <BackLink to={backTo} label={backLabel} />
          <p className="commande-message commande-error" role="alert">
            Impossible d'afficher cette commande : utilisateur non connecté ou
            identifiant invalide.
          </p>
        </div>
      </main>
    );
  }

  if (isLoading) {
    return (
      <main className="contenu-page commande-page">
        <p className="commande-message" role="status">
          Chargement de la commande...
        </p>
      </main>
    );
  }

  if (!order) {
    return (
      <main className="contenu-page commande-page">
        <div className="commande-shell">
          <BackLink to={backTo} label={backLabel} />
          <p className="commande-message commande-error" role="alert">
            {error ?? "Commande introuvable."}
          </p>
        </div>
      </main>
    );
  }

  const isPaid = !order.status || order.status === "PAID";

  return (
    <main className="contenu-page commande-page">
      <div className="commande-shell">
        <BackLink to={backTo} label={backLabel} />

        <div className="commande-entete">
          <h1 className="commande-title">
            Commande #{order.orderNumber ?? order.id}
          </h1>
          {order.status && (
            <span
              className={`mes-commandes__statut mes-commandes__statut--${order.status.toLowerCase()}`}
            >
              {STATUS_LABELS[order.status] ?? order.status}
            </span>
          )}
        </div>

        <section className="commande-card">
          <div className="commande-products">
            {order.items.map((item) => (
              <article className="commande-product" key={item.id}>
                <h2>{item.name}</h2>
                <div className="commande-product-details">
                  <p>
                    <span>Quantité :</span>
                    <strong>{item.quantity}</strong>
                  </p>
                  <span className="commande-prix-pilule">
                    {formatPrice(item.price)}
                  </span>
                </div>
              </article>
            ))}
          </div>

          <section className="commande-promo">
            <h2>Code de promo utilisé</h2>
            <p className="commande-encart-pointille">
              {order.promoCode ?? "Aucun code promo"}
            </p>
          </section>

          <section className="commande-payment">
            <h2>Moyen de paiement utilisé</h2>
            <span className="commande-encart-pointille">
              {order.paymentMethod || "Stripe"}
            </span>
          </section>

          <div className="commande-total">
            <strong>Total</strong>
            <strong>{formatPrice(order.total)}</strong>
          </div>

          <div className="commande-meta">
            {(order.customer.firstName || order.customer.lastName) && (
              <p>
                <span>Client :</span>
                <strong>
                  {order.customer.firstName} {order.customer.lastName}
                </strong>
              </p>
            )}
            {order.createdAt && (
              <p>
                <span>Commandé le :</span>
                <strong>{formatDate(order.createdAt)}</strong>
              </p>
            )}
          </div>

          {downloadError && (
            <p
              className="commande-error commande-telechargement-erreur"
              role="alert"
            >
              {downloadError}
            </p>
          )}

          {isPaid && (
            <button
              type="button"
              className="bouton bouton--pointille commande-facture-btn"
              onClick={() => void handleDownloadInvoice()}
              disabled={isDownloading}
            >
              {isDownloading
                ? "Téléchargement de la facture..."
                : "Télécharger la facture"}
            </button>
          )}
        </section>
      </div>
    </main>
  );
}
