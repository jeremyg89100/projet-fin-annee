import { Fragment, useState } from 'react';
import { Link } from 'react-router-dom';
import { PageHeader } from '../../components/ui/PageHeader';
import { Pagination } from '../../components/ui/Pagination';
import { orderPath } from '../../routes/paths';
import '../../styles/pages/admin-orders.css';

// Données de démonstration en attendant les routes de commandes du backend.
const DEMO_ORDER_IDS = [8, 10, 13];
const DEMO_TOTAL_PAGES = 4;

export function AdminOrdersPage() {
  const [currentPage, setCurrentPage] = useState(1);

  return (
    <main className="contenu-page">
      <PageHeader title="Commandes" />

      <div className="contenu">
        <section className="cadre-pointille admin-commandes">
          <ul className="admin-commandes__liste">
            {DEMO_ORDER_IDS.map((id, index) => (
              <Fragment key={id}>
                {index > 0 && (
                  <li aria-hidden="true" className="admin-commandes__sep">
                    <hr className="separateur separateur--rouille" />
                  </li>
                )}
                <li className="carte admin-commandes__carte">
                  <div className="admin-commandes__haut">
                    <p className="admin-commandes__client">Utilisateur {id}</p>
                    <span className="admin-commandes__prix">Prix $$</span>
                  </div>
                  <Link to={orderPath(id)} className="admin-commandes__voir">
                    Voir la commande
                  </Link>
                </li>
              </Fragment>
            ))}
          </ul>

          <Pagination currentPage={currentPage} totalPages={DEMO_TOTAL_PAGES} onPageChange={setCurrentPage} />
        </section>
      </div>
    </main>
  );
}
