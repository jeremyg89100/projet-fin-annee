import { useState } from "react";
import { Link } from "react-router-dom";
import {
  triggerToxicityPreset,
  type ToxicityPreset,
} from "../../api/toxicityApi";
import { PageHeader } from "../../components/ui/PageHeader";
import { PATHS, adminLogPath } from "../../routes/paths";
import { getErrorMessage } from "../../utils/errors";
import { PromoCodeModal } from "./PromoCodeModal";
import "../../styles/pages/admin-dashboard.css";

// Données de démonstration en attendant les routes d'aperçu du backend.
const LATEST_USER_IDS = [1, 93];

const LATEST_PRODUCTS = [
  { id: 1, name: "Produit #1" },
  { id: 2, name: "Produit #2" },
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
        {/* Rangée 1 (Desktop 3 + 3) : Pilotage rapide */}
        <section
          className="panneau rivete admin__bloc admin__bloc--large admin__bloc--toxicite"
          aria-labelledby="admin-toxicity-title"
        >
          <span className="rivets" aria-hidden="true" />
          <div className="admin__entete">
            <h2 id="admin-toxicity-title" className="admin__titre">
              Contrôle de toxicité
            </h2>
            <hr className="separateur" />
          </div>

          <p className="admin__texte">
            Simule un niveau d'alerte atmosphérique sur l'ensemble de la
            colonie.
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

        <section
          className="panneau rivete admin__bloc admin__bloc--large admin__bloc--accent"
          aria-labelledby="admin-promo-title"
        >
          <span className="rivets" aria-hidden="true" />
          <div className="admin__entete">
            <h2 id="admin-promo-title" className="admin__titre">
              Codes promo
            </h2>
            <hr className="separateur" />
          </div>

          <p className="admin__texte">
            Crée une réduction valable sur une période donnée pour la boutique.
          </p>

          {createdPromoCode && (
            <p className="admin__succes" role="status">
              Le code <strong>{createdPromoCode}</strong> a été créé.
            </p>
          )}

          <div className="admin__actions">
            <button
              type="button"
              className="bouton bouton--plein admin__action"
              onClick={() => {
                setCreatedPromoCode(null);
                setIsPromoModalOpen(true);
              }}
            >
              + Créer un code promo
            </button>
          </div>
        </section>

        {/* Rangée 2 (Desktop 2 + 2 + 2) : Gestion Boutique & Communauté */}
        <section
          className="panneau rivete admin__bloc admin__bloc--tiers"
          aria-labelledby="admin-users-title"
        >
          <span className="rivets" aria-hidden="true" />
          <div className="admin__entete">
            <h2 id="admin-users-title" className="admin__titre">
              Utilisateurs
            </h2>
            <hr className="separateur" />
          </div>

          <ul className="admin__liste">
            {LATEST_USER_IDS.map((id) => (
              <li key={id}>
                <Link to={PATHS.adminUsers} className="admin__etiquette">
                  Utilisateur #{id}
                </Link>
              </li>
            ))}
          </ul>

          <div className="admin__actions">
            <Link
              to={PATHS.adminUsers}
              className="bouton bouton--contour admin__action"
            >
              Gérer les utilisateurs
            </Link>
          </div>
        </section>

        <section
          className="panneau rivete admin__bloc admin__bloc--tiers"
          aria-labelledby="admin-products-title"
        >
          <span className="rivets" aria-hidden="true" />
          <div className="admin__entete">
            <h2 id="admin-products-title" className="admin__titre">
              Produits
            </h2>
            <hr className="separateur" />
          </div>

          <ul className="admin__liste">
            {LATEST_PRODUCTS.map((product) => (
              <li key={product.id}>
                <Link to={PATHS.products} className="admin__etiquette">
                  {product.name}
                </Link>
              </li>
            ))}
          </ul>

          <div className="admin__actions">
            <Link
              to={PATHS.adminAddProduct}
              className="bouton bouton--plein admin__action"
            >
              + Ajouter un produit
            </Link>
            <Link
              to={PATHS.products}
              className="bouton bouton--pointille admin__action"
            >
              Voir le catalogue
            </Link>
          </div>
        </section>

        <section
          className="panneau rivete admin__bloc admin__bloc--tiers"
          aria-labelledby="admin-orders-title"
        >
          <span className="rivets" aria-hidden="true" />
          <div className="admin__entete">
            <h2 id="admin-orders-title" className="admin__titre">
              Commandes
            </h2>
            <hr className="separateur" />
          </div>

          <ul className="admin__liste">
            {LATEST_ORDER_IDS.map((id) => (
              <li key={id}>
                <Link to={PATHS.adminOrders} className="admin__etiquette">
                  Commande #{id}
                </Link>
              </li>
            ))}
          </ul>

          <div className="admin__actions">
            <Link
              to={PATHS.adminOrders}
              className="bouton bouton--contour admin__action"
            >
              Voir les commandes
            </Link>
          </div>
        </section>

        {/* Rangée 3 (Desktop 3 + 3) : Suivi & Maintenance */}
        <section
          className="panneau rivete admin__bloc admin__bloc--large"
          aria-labelledby="admin-requests-title"
        >
          <span className="rivets" aria-hidden="true" />
          <div className="admin__entete">
            <h2 id="admin-requests-title" className="admin__titre">
              Réclamations
            </h2>
            <hr className="separateur" />
          </div>

          <p className="admin__texte">
            Consulte et traite les demandes ainsi que les messages envoyés par
            les habitants.
          </p>

          <div className="admin__actions">
            <Link
              to={PATHS.adminRequests}
              className="bouton bouton--contour admin__action"
            >
              Voir les réclamations
            </Link>
          </div>
        </section>

        <section
          className="panneau rivete admin__bloc admin__bloc--large"
          aria-labelledby="admin-logs-title"
        >
          <span className="rivets" aria-hidden="true" />
          <div className="admin__entete">
            <h2 id="admin-logs-title" className="admin__titre">
              Derniers logs
            </h2>
            <hr className="separateur" />
          </div>

          <ul className="admin__liste admin__liste--verticale">
            {LATEST_LOGS.map((log) => (
              <li key={log.id}>
                <Link to={adminLogPath(log.id)} className="admin__log">
                  <span className="admin__log-id">Log #{log.id}</span>
                  <span className="admin__log-theme">{log.topic}</span>
                </Link>
              </li>
            ))}
          </ul>

          <div className="admin__actions">
            <Link
              to={PATHS.adminLogs}
              className="bouton bouton--contour admin__action"
            >
              Voir tous les logs
            </Link>
          </div>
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
