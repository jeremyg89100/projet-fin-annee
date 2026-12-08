import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { cancelPendingOrder } from "../api/stripeApi";
import { getToken } from "../api/tokenStorage";
import { PageHeader } from "../components/ui/PageHeader";
import { PATHS } from "../routes/paths";
import "../styles/pages/checkout.css";

export function CheckoutCancelPage() {
  const [searchParams] = useSearchParams();
  const orderId = searchParams.get("order_id")?.trim() ?? "";
  const [orderNumber, setOrderNumber] = useState<string | null>(null);

  useEffect(() => {
    if (!orderId || !getToken()) return;

    let isCancelled = false;

    cancelPendingOrder(orderId)
      .then((res) => {
        if (!isCancelled) {
          setOrderNumber(res.orderNumber);
        }
      })
      .catch(() => {});

    return () => {
      isCancelled = true;
    };
  }, [orderId]);

  return (
    <main className="contenu-page">
      <PageHeader eyebrow="Paiement Stripe" title="Paiement annulé" />

      <div className="contenu checkout">
        <section className="carte rivete checkout__carte">
          <span className="rivets" aria-hidden="true" />

          <p className="checkout__badge checkout__badge--erreur">
            Transaction interrompue
          </p>
          <h2 className="titre-carte">
            {orderNumber
              ? `Commande ${orderNumber} annulée`
              : "Paiement annulé"}
          </h2>
          <hr className="separateur" />

          <p className="checkout__texte">
            Aucun montant n'a été débité. Tous les articles de ton panier ont
            été conservés pour que tu puisses modifier ta commande ou réessayer
            quand tu veux.
          </p>

          <div className="checkout__actions">
            <Link to={PATHS.cart} className="bouton bouton--plein">
              Retourner au panier
            </Link>
            <Link to={PATHS.products} className="bouton bouton--pointille">
              Continuer mes achats
            </Link>
          </div>
        </section>
      </div>
    </main>
  );
}
