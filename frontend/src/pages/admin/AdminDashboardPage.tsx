import { useState } from 'react';
import { Link } from 'react-router-dom';
import { PageHeader } from '../../components/ui/PageHeader';
import { PATHS } from '../../routes/paths';
import { PromoCodeModal } from './PromoCodeModal';
import '../../styles/pages/admin-dashboard.css';

// Données de démonstration en attendant les routes admin du backend.
const LATEST_USER_IDS = [1, 93];
const LATEST_PRODUCTS = [
  { id: 1, name: 'Nom' },
  { id: 2, name: 'Nom' },
];
const LATEST_ORDER_IDS = [93, 94];

export function AdminDashboardPage() {
  const [isPromoModalOpen, setIsPromoModalOpen] = useState(false);
  const [createdPromoCode, setCreatedPromoCode] = useState<string | null>(null);

  return (
    <main className="contenu-page">
      <PageHeader eyebrow="Le dernier refuge" title="Administrateur" withGear />

      <div className="contenu admin">
        <section className="panneau admin__bloc" aria-labelledby="admin-users-title">
          <h2 id="admin-users-title" className="admin__titre">
            Nouveaux utilisateurs
          </h2>
          <ul className="admin__liste">
            {LATEST_USER_IDS.map((id) => (
              <li key={id}>
                <Link to={PATHS.adminUsers} className="admin__etiquette admin__etiquette--bordee">
                  Utilisateur #{id}
                </Link>
              </li>
            ))}
          </ul>
          <Link to={PATHS.adminUsers} className="admin__lien">
            Voir la liste des utilisateurs
          </Link>
        </section>

        <section className="panneau panneau--clair admin__bloc admin__bloc--clair" aria-labelledby="admin-products-title">
          <h2 id="admin-products-title" className="admin__titre">
            Nouveaux Produits
          </h2>
          <ul className="admin__liste">
            {LATEST_PRODUCTS.map((product) => (
              <li key={product.id}>
                <Link to={PATHS.products} className="admin__mini-produit">
                  <span className="admin__mini-image" />
                  {product.name}
                </Link>
              </li>
            ))}
          </ul>
          <div className="admin__liens">
            <Link to={PATHS.products} className="admin__lien">
              Voir la liste des produits
            </Link>
            <Link to={PATHS.adminAddProduct} className="admin__lien">
              + Ajouter un produit
            </Link>
          </div>
        </section>

        <section className="panneau admin__bloc" aria-labelledby="admin-orders-title">
          <h2 id="admin-orders-title" className="admin__titre">
            Nouvelles commandes
          </h2>
          <ul className="admin__liste">
            {LATEST_ORDER_IDS.map((id) => (
              <li key={id}>
                <Link to={PATHS.adminOrders} className="admin__etiquette">
                  Commande #{id}
                </Link>
              </li>
            ))}
          </ul>
          <Link to={PATHS.adminOrders} className="admin__lien">
            Voir la liste des commandes disponibles
          </Link>
        </section>
        <section className="panneau panneau--clair admin__bloc admin__bloc--clair" aria-labelledby="admin-requests-title">
          <h2 id="admin-requests-title" className="admin__titre">
            Réclamation
          </h2>
          <p className="admin__texte">Demandes envoyées depuis la page Contact.</p>
          <Link to={PATHS.adminRequests} className="admin__lien">
            Voir les réclamations
          </Link>
        </section>

        <section className="panneau panneau--clair admin__bloc admin__bloc--clair" aria-labelledby="admin-promo-title">
          <h2 id="admin-promo-title" className="admin__titre">
            Codes promo
          </h2>
          <p className="admin__texte">Crée une réduction valable sur une période donnée.</p>
          {createdPromoCode && (
            <p className="admin__succes" role="status">
              Le code {createdPromoCode} a été créé.
            </p>
          )}
          <button
            type="button"
            className="admin__lien admin__lien--bouton"
            onClick={() => {
              setCreatedPromoCode(null);
              setIsPromoModalOpen(true);
            }}
          >
            + Créer un code promo
          </button>
        </section>

        <section className="panneau admin__bloc" aria-labelledby="admin-logger-title">
          <h2 id="admin-logger-title" className="admin__titre">
            Logger
          </h2>
          <p className="admin__texte">Journal des erreurs du serveur.</p>
          <Link to={PATHS.adminLogs} className="admin__lien">
            Voir les logs
          </Link>
        </section>
      </div>

      {isPromoModalOpen && (
        <PromoCodeModal onClose={() => setIsPromoModalOpen(false)} onCreated={setCreatedPromoCode} />
      )}
    </main>
  );
}
