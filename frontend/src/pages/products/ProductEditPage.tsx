import { useState, type ChangeEvent, type FormEvent } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { getCurrentUser } from '../../api/authApi';
import { getProduct, updateProduct } from '../../api/productApi';
import { PageHeader } from '../../components/ui/PageHeader';
import { useAsyncData } from '../../hooks/useAsyncData';
import { PATHS, productPath } from '../../routes/paths';
import { getErrorMessage } from '../../utils/errors';
import '../../styles/pages/product-edit.css';

interface ProductForm {
  name: string;
  price: string;
  quantity: string;
  description: string;
  imageUrl: string;
}

function validate(form: ProductForm): string | null {
  const price = Number(form.price);
  const quantity = Number(form.quantity);
  if (!form.name.trim()) return 'Le nom du produit est obligatoire.';
  if (!Number.isFinite(price) || price < 0) return 'Le prix doit être un nombre positif.';
  if (!Number.isInteger(quantity) || quantity < 0) return 'La quantité doit être un entier positif.';
  return null;
}

/** Charge le produit à éditer, après avoir vérifié que l'utilisateur a le droit de le faire. */
async function loadEditableProduct(productId: string | undefined): Promise<ProductForm | null> {
  if (!productId) throw new Error('Identifiant du produit manquant.');

  const user = await getCurrentUser();
  if (user.role !== 'ADMIN' && user.role !== 'EDITOR') return null;

  const product = await getProduct(productId);
  return {
    name: product.name,
    price: String(product.currentPrice),
    quantity: String(product.stockQuantity),
    description: product.description ?? '',
    imageUrl: product.imageUrl ?? '',
  };
}

export function ProductEditPage() {
  const { productId } = useParams();
  const navigate = useNavigate();
  const { data: initialForm, error: loadError, isLoading } = useAsyncData(
    () => loadEditableProduct(productId),
    [productId],
  );
  const [edits, setEdits] = useState<Partial<ProductForm>>({});
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (isLoading) {
    return <main className="contenu-page">Chargement du produit...</main>;
  }

  if (!initialForm) {
    if (!loadError) {
      navigate(PATHS.products, { replace: true });
      return null;
    }
    return (
      <main className="contenu-page">
        <p role="alert">{loadError}</p>
        <button type="button" onClick={() => navigate(PATHS.products)}>
          Retour aux produits
        </button>
      </main>
    );
  }

  const form: ProductForm = { ...initialForm, ...edits };

  const handleChange = (event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = event.target;
    setEdits((current) => ({ ...current, [name]: value }));
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!productId) return;

    const validationError = validate(form);
    setError(validationError);
    if (validationError) return;

    setIsSaving(true);
    try {
      await updateProduct(productId, {
        name: form.name.trim(),
        currentPrice: Number(form.price),
        stockQuantity: Number(form.quantity),
        description: form.description.trim() || null,
        imageUrl: form.imageUrl.trim() || null,
      });
      navigate(productPath(productId));
    } catch (saveError) {
      setError(getErrorMessage(saveError, 'Une erreur est survenue pendant la sauvegarde.'));
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <main className="contenu-page">
      <PageHeader title="Éditer un produit" />

      <section className="contenu editer-produit">
        <form onSubmit={handleSubmit}>
          <div className="editer-produit__champ">
            <label htmlFor="name">Nom</label>
            <input id="name" name="name" type="text" value={form.name} onChange={handleChange} required />
          </div>

          <div className="editer-produit__ligne">
            <div className="editer-produit__champ">
              <label htmlFor="quantity">Quantité</label>
              <input
                id="quantity"
                name="quantity"
                type="number"
                min="0"
                step="1"
                value={form.quantity}
                onChange={handleChange}
                required
              />
            </div>

            <div className="editer-produit__champ">
              <label htmlFor="price">Prix</label>
              <input
                id="price"
                name="price"
                type="number"
                min="0"
                step="0.01"
                value={form.price}
                onChange={handleChange}
                required
              />
            </div>
          </div>

          <div className="editer-produit__champ">
            <label htmlFor="description">Description</label>
            <textarea
              id="description"
              name="description"
              value={form.description}
              onChange={handleChange}
              rows={3}
              placeholder="Ajouter une description..."
            />
          </div>

          <div className="editer-produit__champ">
            <label>Image</label>
            {form.imageUrl ? (
              <img className="editer-produit__image" src={form.imageUrl} alt={`Photo de ${form.name}`} />
            ) : (
              <div className="editer-produit__image-placeholder">Photo actuelle du produit</div>
            )}
          </div>

          {error && (
            <p className="editer-produit__erreur" role="alert">
              {error}
            </p>
          )}

          <div className="editer-produit__actions">
            <button type="button" onClick={() => navigate(PATHS.products)} disabled={isSaving}>
              Annuler
            </button>
            <button type="submit" disabled={isSaving}>
              {isSaving ? 'Sauvegarde...' : 'Sauvegarder'}
            </button>
          </div>
        </form>
      </section>
    </main>
  );
}
