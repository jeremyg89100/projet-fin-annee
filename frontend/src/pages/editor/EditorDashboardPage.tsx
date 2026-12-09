import { Link } from "react-router-dom";
import { PageHeader } from "../../components/ui/PageHeader";
import { PATHS } from "../../routes/paths";
import "../../styles/pages/admin-dashboard.css";

export function EditorDashboardPage() {
  return (
    <main className="contenu-page">
      <PageHeader eyebrow="Le dernier refuge" title="Editeur" withGear />

      <div className="contenu admin">
        <section
          className="panneau rivete admin__bloc admin__bloc--large"
          aria-labelledby="admin-products-title"
        >
          <span className="rivets" aria-hidden="true" />
          <div className="admin__entete">
            <h2 id="admin-products-title" className="admin__titre">
              Produits
            </h2>
            <hr className="separateur" />
          </div>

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
      </div>
    </main>
  );
}