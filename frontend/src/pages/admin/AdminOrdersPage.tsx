import { Fragment, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { BackLink } from "../../components/ui/BackLink";
import { PageHeader } from "../../components/ui/PageHeader";
import { Pagination } from "../../components/ui/Pagination";
import { useAdminOrders } from "../../hooks/useAdminOrders";
import { useUnauthorizedRedirect } from "../../hooks/useUnauthorizedRedirect";
import { PATHS, orderPath } from "../../routes/paths";
import "../../styles/pages/admin-orders.css";

const formatPrice = (amount: number) =>
  new Intl.NumberFormat("fr-FR", {
    style: "currency",
    currency: "EUR",
  }).format(amount);

export function AdminOrdersPage() {
  const [currentPage, setCurrentPage] = useState(1);
  const { orders, totalPages, isLoading, error } = useAdminOrders(currentPage);
  const redirectIfUnauthorized = useUnauthorizedRedirect();

  useEffect(() => {
    if (error) {
      redirectIfUnauthorized(error);
    }
  }, [error, redirectIfUnauthorized]);

  return (
    <main className="contenu-page">
      <BackLink to={PATHS.admin} label="Retour à l'administration" />
      <PageHeader title="Commandes" />

      <div className="contenu">
        <section className="cadre-pointille admin-commandes">
          {isLoading && <p>Chargement des commandes...</p>}

          {!isLoading && error && <p role="alert">{error}</p>}

          {!isLoading && !error && orders.length === 0 && (
            <p>Aucune commande enregistrée.</p>
          )}

          {!isLoading && !error && orders.length > 0 && (
            <ul className="admin-commandes__liste">
              {orders.map((commande, index) => (
                <Fragment key={commande.id}>
                  {index > 0 && (
                    <li aria-hidden="true" className="admin-commandes__sep">
                      <hr className="separateur separateur--rouille" />
                    </li>
                  )}
                  <li className="carte admin-commandes__carte">
                    <div className="admin-commandes__haut">
                      <p className="admin-commandes__client">
                        {commande.clientLabel}
                      </p>
                      <span className="admin-commandes__prix">
                        {formatPrice(commande.price)}
                      </span>
                    </div>
                    <Link
                      to={orderPath(commande.id)}
                      state={{ from: PATHS.adminOrders }}
                      className="admin-commandes__voir"
                    >
                      Voir la commande
                    </Link>
                  </li>
                </Fragment>
              ))}
            </ul>
          )}

          <Pagination
            currentPage={currentPage}
            totalPages={totalPages}
            onPageChange={setCurrentPage}
          />
        </section>
      </div>
    </main>
  );
}
