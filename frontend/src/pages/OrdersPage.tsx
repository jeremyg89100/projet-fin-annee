import { Fragment, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { getUserOrders } from "../api/orderApi";
import { BackLink } from "../components/ui/BackLink";
import { PageHeader } from "../components/ui/PageHeader";
import { Pagination } from "../components/ui/Pagination";
import { useAsyncData } from "../hooks/useAsyncData";
import { useCurrentUser } from "../hooks/useCurrentUser";
import { useUnauthorizedRedirect } from "../hooks/useUnauthorizedRedirect";
import { PATHS, orderPath } from "../routes/paths";
import { formatDate, formatPrice } from "../utils/format";
import "../styles/pages/admin-orders.css";
import "../styles/pages/order.css";

const ORDERS_PER_PAGE = 3;

const STATUS_LABELS: Record<string, string> = {
  PAID: "Payée",
  PENDING: "En attente",
  CANCELLED: "Annulée",
  PAYMENT_FAILED: "Paiement échoué",
  REFUNDED: "Remboursée",
};

export function OrdersPage() {
  const { user, isLoggedIn } = useCurrentUser();
  const redirectIfUnauthorized = useUnauthorizedRedirect();
  const [currentPage, setCurrentPage] = useState(1);

  const {
    data: orders,
    error,
    isLoading,
  } = useAsyncData(async () => {
    if (!isLoggedIn) return [];
    try {
      return await getUserOrders(user?.id);
    } catch (loadError) {
      redirectIfUnauthorized(loadError);
      throw loadError;
    }
  }, [isLoggedIn, user?.id]);

  useEffect(() => {
    if (!isLoggedIn) {
      redirectIfUnauthorized(new Error("Non connecté"));
    }
  }, [isLoggedIn, redirectIfUnauthorized]);

  const allOrders = orders ?? [];
  const totalPages = Math.max(1, Math.ceil(allOrders.length / ORDERS_PER_PAGE));
  const safePage = Math.min(currentPage, totalPages);
  const paginatedOrders = allOrders.slice(
    (safePage - 1) * ORDERS_PER_PAGE,
    safePage * ORDERS_PER_PAGE,
  );

  return (
    <main className="contenu-page">
      <div className="contenu mes-commandes__retour">
        <BackLink to={PATHS.account} label="Retour à mon compte" />
      </div>

      <PageHeader eyebrow="Mon espace" title="Commandes" />

      <div className="contenu">
        <section className="cadre-pointille admin-commandes">
          {!isLoggedIn && (
            <div className="mes-commandes__vide">
              <p>Connecte-toi pour consulter tes commandes.</p>
              <Link to={PATHS.login} className="bouton bouton--plein">
                Se connecter
              </Link>
            </div>
          )}

          {isLoggedIn && isLoading && (
            <p className="mes-commandes__etat" role="status">
              Chargement de tes commandes...
            </p>
          )}

          {isLoggedIn && !isLoading && error && (
            <p className="mes-commandes__erreur" role="alert">
              {error}
            </p>
          )}

          {isLoggedIn && !isLoading && !error && allOrders.length === 0 && (
            <div className="mes-commandes__vide">
              <p>Tu n'as encore passé aucune commande.</p>
              <Link to={PATHS.products} className="bouton bouton--plein">
                Découvrir la boutique
              </Link>
            </div>
          )}

          {isLoggedIn && !isLoading && !error && paginatedOrders.length > 0 && (
            <ul className="admin-commandes__liste">
              {paginatedOrders.map((commande, index) => (
                <Fragment key={commande.id}>
                  {index > 0 && (
                    <li aria-hidden="true" className="admin-commandes__sep">
                      <hr className="separateur separateur--rouille" />
                    </li>
                  )}
                  <li className="carte admin-commandes__carte">
                    <div className="admin-commandes__haut">
                      <div>
                        <p className="admin-commandes__client">
                          Commande {commande.orderNumber}
                        </p>
                        {commande.createdAt && (
                          <p className="mes-commandes__date">
                            {formatDate(commande.createdAt)}
                          </p>
                        )}
                      </div>
                      <span className="admin-commandes__prix">
                        {formatPrice(commande.total)}
                      </span>
                    </div>

                    {commande.status && (
                      <span
                        className={`mes-commandes__statut mes-commandes__statut--${commande.status.toLowerCase()}`}
                      >
                        {STATUS_LABELS[commande.status] ?? commande.status}
                      </span>
                    )}

                    <Link
                      to={orderPath(commande.id)}
                      className="admin-commandes__voir"
                    >
                      Voir la commande
                    </Link>
                  </li>
                </Fragment>
              ))}
            </ul>
          )}

          {isLoggedIn && !isLoading && !error && (
            <Pagination
              currentPage={safePage}
              totalPages={totalPages}
              onPageChange={setCurrentPage}
            />
          )}
        </section>
      </div>
    </main>
  );
}
