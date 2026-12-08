import { useState } from "react";
import { Link } from "react-router-dom";
import { PageHeader } from "../../components/ui/PageHeader";
import { PATHS, adminLogPath } from "../../routes/paths";
import { PromoCodeModal } from "./PromoCodeModal";
import {
  triggerToxicityPreset,
  type ToxicityPreset,
} from "../../api/toxicityApi";
import { getErrorMessage } from "../../utils/errors";
import "../../styles/pages/admin-dashboard.css";

// Données de démonstration en attendant les routes admin du backend.
const LATEST_USER_IDS = [1, 93];

const LATEST_PRODUCTS = [
  { id: 1, name: "Nom" },
  { id: 2, name: "Nom" },
];

const LATEST_LOGS = [
  {
    id: 4,
    topic: "Thème du log",
  },
];

const LATEST_ORDER_IDS = [93, 94];

export function AdminDashboardPage() {
  const [isPromoModalOpen, setIsPromoModalOpen] = useState(false);
  const [createdPromoCode, setCreatedPromoCode] = useState<string | null>(null);
  const [isUpdatingToxicity, setIsUpdatingToxicity] = useState(false);
  const [toxicityMessage, setToxicityMessage] = useState<string | null>(null);
  const [toxicityError, setToxicityError] = useState<string | null>(null);

  const handleToxicityPreset = async (
    preset: ToxicityPreset,
    label: string,
  ) => {
    if (isUpdatingToxicity) return;
    setIsUpdatingToxicity(true);
    setToxicityError(null);
    setToxicityMessage(null);
    try {
      const level = await triggerToxicityPreset(preset);
      setToxicityMessage(`${label} activé (${level}%).`);
    } catch (error) {
      setToxicityError(
        getErrorMessage(error, "Impossible de modifier la toxicité."),
      );
    } finally {
      setIsUpdatingToxicity(false);
    }
  };

  return (
    <main className="contenu-page">
      <PageHeader eyebrow="Le dernier refuge" title="Administrateur" withGear />

      <div className="contenu admin">
        <section
          className="panneau admin__bloc"
          aria-labelledby="admin-users-title"
        >
          <h2 id="admin-users-title" className="admin__titre">
            Nouveaux utilisateurs
          </h2>

          <ul className="admin__liste">
            {LATEST_USER_IDS.map((id) => (
              <li key={id}>
                <Link
                  to={PATHS.adminUsers}
                  className="admin__etiquette admin__etiquette--bordee"
                >
                  Utilisateur #{id}
                </Link>
              </li>
            ))}
          </ul>

          <Link to={PATHS.adminUsers} className="admin__lien">
            Voir la liste des utilisateurs
          </Link>
        </section>

        <section
          className="panneau panneau--clair admin__bloc admin__bloc--clair"
          aria-labelledby="admin-products-title"
        >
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

        <section
          className="panneau admin__bloc admin__bloc--commandes"
          aria-labelledby="admin-orders-title"
        >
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

        <section
          className="panneau admin__bloc admin__bloc--requêtes"
          aria-labelledby="admin-requests-title"
        >
          <h2 id="admin-requests-title" className="admin__titre">
            Réclamations
          </h2>

          <p>
            Consulte les demandes et les messages envoyés par les utilisateurs.
          </p>

          <Link to={PATHS.adminRequests} className="admin__lien">
            Voir toutes les réclamations
          </Link>
        </section>

        <section
          className="panneau panneau--clair admin__bloc admin__bloc--clair"
          aria-labelledby="admin-promo-title"
        >
          <h2 id="admin-promo-title" className="admin__titre">
            Codes promo
          </h2>
          <p className="admin__texte">
            Crée une réduction valable sur une période donnée.
          </p>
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

        <section
          className="panneau admin__bloc admin__bloc--logs"
          aria-labelledby="admin-logs-title"
        >
          <h2 id="admin-logs-title" className="admin__titre">
            Derniers logs
          </h2>

          <ul className="admin__liste admin__liste--verticale">
            {LATEST_LOGS.map((log) => (
              <li key={log.id}>
                <Link to={adminLogPath(log.id)} className="admin__log">
                  <span>Log #{log.id}</span>
                  <span className="admin__log-thème">{log.topic}</span>
                </Link>
              </li>
            ))}
          </ul>

          <Link to={PATHS.adminLogs} className="admin__lien">
            Voir la liste des logs
          </Link>
        </section>
        <section
          className="panneau admin__bloc admin__bloc--toxicite"
          aria-labelledby="admin-toxicity-title"
        >
          <h2 id="admin-toxicity-title" className="admin__titre">
            Contrôle de toxicité
          </h2>
          <p className="admin__texte">
            Simule un niveau d'alerte atmosphérique.
          </p>

          <div className="admin__toxicite-boutons">
            <button
              type="button"
              className="admin__btn-toxicite admin__btn-toxicite--rouge"
              onClick={() =>
                void handleToxicityPreset("red-alert", "Alerte rouge")
              }
              disabled={isUpdatingToxicity}
            >
              Alerte rouge
            </button>
            <button
              type="button"
              className="admin__btn-toxicite admin__btn-toxicite--vert"
              onClick={() =>
                void handleToxicityPreset("no-alert", "Niveau normal")
              }
              disabled={isUpdatingToxicity}
            >
              Normal
            </button>
            <button
              type="button"
              className="admin__btn-toxicite admin__btn-toxicite--bleu"
              onClick={() =>
                void handleToxicityPreset("six-seven", "Seuil 67%")
              }
              disabled={isUpdatingToxicity}
            >
              67 %
            </button>
          </div>

          {toxicityMessage && (
            <p className="admin__succes" role="status">
              {toxicityMessage}
            </p>
          )}
          {toxicityError && (
            <p className="admin__erreur" role="alert">
              {toxicityError}
            </p>
          )}
        </section>
      </div>

      {isPromoModalOpen && (
        <PromoCodeModal
          onClose={() => setIsPromoModalOpen(false)}
          onCreated={setCreatedPromoCode}
        />
      )}
    </main>
  );
}
