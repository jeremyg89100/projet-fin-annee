import { useState, type FormEvent } from 'react';
import { PageHeader } from '../../components/ui/PageHeader';
import '../../styles/pages/admin-add-product.css';

/** Formulaire d'ajout de produit (pas encore relié au backend : aucune route de création n'existe). */
export function AdminAddProductPage() {
  const [fileName, setFileName] = useState<string | null>(null);
  const [isSaved, setIsSaved] = useState(false);

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setIsSaved(true);
  };

  return (
    <main className="contenu-page">
      <PageHeader title="Ajouter un produit" />

      <div className="contenu">
        <form className="carte rivete ajout-produit" onSubmit={handleSubmit}>
          <span className="rivets" aria-hidden="true" />

          <div className="champ champ--clair">
            <label htmlFor="new-product-name">Nom</label>
            <input id="new-product-name" type="text" required />
          </div>

          <div className="ajout-produit__ligne">
            <div className="champ champ--clair">
              <label htmlFor="new-product-quantity">Quantité</label>
              <input id="new-product-quantity" type="number" min={0} defaultValue={1} required />
            </div>
            <div className="champ champ--clair ajout-produit__prix">
              <label htmlFor="new-product-price">Prix</label>
              <input id="new-product-price" type="number" min={0} step="0.01" required />
              <span aria-hidden="true">€</span>
            </div>
          </div>

          <div className="champ champ--clair">
            <label htmlFor="new-product-description">Description</label>
            <textarea id="new-product-description" placeholder="Ajouter la description de votre produit..." />
          </div>

          <div className="champ">
            <span className="ajout-produit__label">Image</span>
            <label htmlFor="new-product-image" className="ajout-produit__fichier">
              {fileName ?? 'Choisir un fichier…'}
            </label>
            <input
              id="new-product-image"
              className="sr-only"
              type="file"
              accept="image/*"
              onChange={(event) => setFileName(event.target.files?.[0]?.name ?? null)}
            />
          </div>

          {isSaved && (
            <p className="ajout-produit__ok" role="status">
              Produit sauvegardé.
            </p>
          )}

          <button type="submit" className="bouton bouton--pointille ajout-produit__bouton">
            Sauvegarder
          </button>
        </form>
      </div>
    </main>
  );
}
