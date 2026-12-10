import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { isApiError } from "../api/client";
import {
  downloadOrderInvoicePdf,
  verifyCheckoutSession,
  type VerifyCheckoutSessionResponse,
} from "../api/stripeApi";
import { PageHeader } from "../components/ui/PageHeader";
import { PATHS } from "../routes/paths";
import { clearCart } from "../services/cartService";
import { getErrorMessage } from "../utils/errors";
import { formatDate, formatPrice } from "../utils/format";
import "../styles/pages/checkout.css";

export function CheckoutSuccessPage() {
  const [searchParams] = useSearchParams();
  const sessionId = searchParams.get("session_id")?.trim() ?? "";

  const [result, setResult] = useState<VerifyCheckoutSessionResponse | null>(
    null,
  );
  const [isLoading, setIsLoading] = useState(Boolean(sessionId));
  const [error, setError] = useState<string | null>(
    sessionId ? null : "Aucune session de paiement trouvée dans cette adresse.",
  );
  const [needsLogin, setNeedsLogin] = useState(false);
  const [retryCount, setRetryCount] = useState(0);

  const [isDownloadingPdf, setIsDownloadingPdf] = useState(false);
  const [pdfError, setPdfError] = useState<string | null>(null);

  useEffect(() => {
    if (!sessionId) return;

    let isCancelled = false;

    verifyCheckoutSession(sessionId)
      .then(async (data) => {
        if (isCancelled) return;
        setResult(data);

        if (data.paymentStatus === "paid" || data.order.status === "PAID") {
          await clearCart().catch(() => {});
        }
      })
      .catch((verifyError) => {
        if (isCancelled) return;
        if (isApiError(verifyError, 401)) {
          setNeedsLogin(true);
        }
        setError(
          getErrorMessage(
            verifyError,
            "Impossible de vérifier le statut de ton paiement pour le moment.",
          ),
        );
      })
      .finally(() => {
        if (!isCancelled) setIsLoading(false);
      });

    return () => {
      isCancelled = true;
    };
  }, [sessionId, retryCount]);

  const handleRetry = () => {
    setIsLoading(true);
    setError(null);
    setNeedsLogin(false);
    setRetryCount((count) => count + 1);
  };

  const handleDownloadInvoice = async () => {
    if (!result || isDownloadingPdf) return;

    setPdfError(null);
    setIsDownloadingPdf(true);
    try {
      await downloadOrderInvoicePdf(
        result.order.userId,
        result.order.id,
        result.order.orderNumber,
      );
    } catch (downloadError) {
      setPdfError(
        getErrorMessage(
          downloadError,
          "Impossible de télécharger la facture PDF.",
        ),
      );
    } finally {
      setIsDownloadingPdf(false);
    }
  };

  const isPaid =
    result !== null &&
    (result.paymentStatus === "paid" || result.order.status === "PAID");

  return (
    <main className="contenu-page">
      <PageHeader eyebrow="Paiement Stripe" title="Confirmation de commande" />

      <div className="contenu checkout">
        <section className="carte rivete checkout__carte">
          <span className="rivets" aria-hidden="true" />

          {isLoading && (
            <p className="checkout__texte" role="status">
              Vérification de ton paiement auprès de Stripe...
            </p>
          )}

          {!isLoading && error && (
            <>
              <p className="checkout__badge checkout__badge--erreur">
                Vérification impossible
              </p>
              <p className="checkout__texte" role="alert">
                {error}
              </p>
              <div className="checkout__actions">
                {needsLogin ? (
                  <Link to={PATHS.login} className="bouton bouton--plein">
                    Se connecter
                  </Link>
                ) : (
                  sessionId && (
                    <button
                      type="button"
                      className="bouton bouton--plein"
                      onClick={() => setRetryCount((count) => count + 1)}
                    >
                      Réessayer la vérification
                    </button>
                  )
                )}
                <Link to={PATHS.cart} className="bouton bouton--contour">
                  Retour au panier
                </Link>
              </div>
            </>
          )}

          {!isLoading && !error && result && !isPaid && (
            <>
              <p className="checkout__badge checkout__badge--attente">
                Paiement non confirmé
              </p>
              <p className="checkout__texte">
                Le paiement pour la commande{" "}
                <strong>{result.order.orderNumber}</strong> n'est pas encore
                validé (statut : {result.order.status}). Ton panier a été
                conservé.
              </p>
              <div className="checkout__actions">
                <button
                  type="button"
                  className="bouton bouton--plein"
                  onClick={handleRetry}
                >
                  Actualiser le statut
                </button>
                <Link to={PATHS.cart} className="bouton bouton--contour">
                  Retour au panier
                </Link>
              </div>
            </>
          )}

          {!isLoading && !error && result && isPaid && (
            <>
              <p className="checkout__badge checkout__badge--succes">
                Paiement validé
              </p>
              <h2 className="titre-carte">
                Commande {result.order.orderNumber}
              </h2>
              <hr className="separateur" />

              <p className="checkout__texte">
                Merci pour ta commande ! Ton paiement a bien été confirmé le{" "}
                <strong>{formatDate(result.order.createdAt)}</strong> et ton
                panier a été vidé. Ta facture PDF a également été envoyée dans
                ta boîte mail
              </p>

              <ul className="checkout__articles">
                {result.order.items.map((item) => (
                  <li key={item.id} className="checkout__article">
                    <span>
                      {item.quantity} × {item.productName}
                    </span>
                    <strong>
                      {formatPrice(item.unitPrice * item.quantity)}
                    </strong>
                  </li>
                ))}
              </ul>

              <dl className="checkout__totaux">
                <div>
                  <dt>Sous-total</dt>
                  <dd>{formatPrice(result.order.subtotalAmount)}</dd>
                </div>
                {result.order.discountAmount > 0 && (
                  <div>
                    <dt>
                      Réduction
                      {result.order.discountCode
                        ? ` (${result.order.discountCode})`
                        : ""}
                    </dt>
                    <dd>- {formatPrice(result.order.discountAmount)}</dd>
                  </div>
                )}
                <div className="checkout__total-final">
                  <dt>Total payé</dt>
                  <dd>{formatPrice(result.order.totalAmount)}</dd>
                </div>
              </dl>

              {pdfError && (
                <p className="checkout__erreur" role="alert">
                  {pdfError}
                </p>
              )}

              <div className="checkout__actions">
                <button
                  type="button"
                  className="bouton bouton--plein"
                  onClick={() => void handleDownloadInvoice()}
                  disabled={isDownloadingPdf}
                >
                  {isDownloadingPdf
                    ? "Génération de la facture..."
                    : "Télécharger ma facture PDF"}
                </button>
                <Link to={PATHS.products} className="bouton bouton--contour">
                  Retour à la boutique
                </Link>
              </div>
            </>
          )}
        </section>
      </div>
    </main>
  );
}
