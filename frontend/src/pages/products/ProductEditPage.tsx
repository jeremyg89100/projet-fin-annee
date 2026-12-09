import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { getCurrentUser } from '../../api/authApi';
import { getProduct, updateProduct, uploadProductImage, deleteProduct } from '../../api/productApi';
import { PageHeader } from '../../components/ui/PageHeader';
import { useAsyncData } from '../../hooks/useAsyncData';
import { PATHS, productPath } from '../../routes/paths';
import { getErrorMessage } from '../../utils/errors';
import { createPortal } from 'react-dom';
import '../../styles/pages/product-edit.css';

const MAX_IMAGE_SIZE = 5 * 1024 * 1024;
const ACCEPTED_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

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
  const [isDeleting, setIsDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Libère l'URL de prévisualisation quand elle change ou au démontage
  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);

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
  const isBusy = isSaving || isDeleting;

  const handleChange = (event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = event.target;
    setEdits((current) => ({ ...current, [name]: value }));
  };

  const handleImageChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = ''; // permet de re-sélectionner le même fichier
    if (!file) return;

    if (!ACCEPTED_TYPES.includes(file.type)) {
      setError('Format non supporté (JPG, PNG ou WebP).');
      return;
    }
    if (file.size > MAX_IMAGE_SIZE) {
      setError("L'image ne doit pas dépasser 5 Mo.");
      return;
    }

    setError(null);
    setImageFile(file);
    setPreviewUrl(URL.createObjectURL(file));
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!productId || isBusy) return;

    const validationError = validate(form);
    setError(validationError);

    if (validationError) return;

    setIsSaving(true);

    try {
      // L'image est envoyée à la sauvegarde pour pas avoir des fichiers seuls
      const imageUrl = imageFile ? await uploadProductImage(imageFile) : form.imageUrl;

      await updateProduct(productId, {
        name: form.name.trim(),
        currentPrice: Number(form.price),
        stockQuantity: Number(form.quantity),
        description: form.description.trim() || null,
        imageUrl: imageUrl.trim() || null,
      });

      navigate(productPath(productId));
    } catch (saveError) {
      setError(getErrorMessage(saveError, 'Une erreur est survenue pendant la sauvegarde.'));
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!productId || isSaving || isDeleting) {
      setError("Impossible de supprimer ce produit pour le moment.");
      return;
    }

    setError(null);
    setIsDeleting(true);

    try {
      await deleteProduct(productId);

      setIsDeleteDialogOpen(false);
      navigate(PATHS.products, { replace: true });
    } catch (deleteError) {
      console.error('Erreur suppression produit :', deleteError);

      setError(
        getErrorMessage(
          deleteError,
          'Une erreur est survenue pendant la suppression.',
        ),
      );
    } finally {
      setIsDeleting(false);
    }
  };

  const openDeleteDialog = () => {
    if (!isBusy) {
      setIsDeleteDialogOpen(true);
    }
  };

  return (
    <main className="contenu-page">
      <PageHeader title="Éditer un produit" />

      <section className="contenu editer-produit">
        <form onSubmit={handleSubmit}>
          <div className="editer-produit__champ">
            <label htmlFor="name">Nom</label>
            <input
              id="name"
              name="name"
              type="text"
              value={form.name}
              onChange={handleChange}
              required
            />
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
            <label htmlFor="image">Image</label>
            <input
              id="image"
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={handleImageChange}
              hidden
            />
            <button
              type="button"
              className="editer-produit__image-bouton"
              onClick={() => fileInputRef.current?.click()}
              disabled={isSaving}
              aria-label="Changer l'image du produit"
            >
              {previewUrl || form.imageUrl ? (
                <img
                  className="editer-produit__image"
                  src={previewUrl ?? form.imageUrl}
                  alt={`Photo de ${form.name}`}
                />
              ) : (
                <div className="editer-produit__image-placeholder">Cliquer pour ajouter une image</div>
              )}
            </button>
            <label>Image</label>

            {form.imageUrl ? (
              <img
                className="editer-produit__image"
                src={form.imageUrl}
                alt={`Photo de ${form.name}`}
              />
            ) : (
              <div className="editer-produit__image-placeholder">
                Photo actuelle du produit
              </div>
            )}
          </div>

          {error && (
            <p className="editer-produit__erreur" role="alert">
              {error}
            </p>
          )}

          <div className="editer-produit__actions">
            <button type="button" onClick={() => navigate(PATHS.products)} disabled={isBusy}>
              Annuler
            </button>

            <button type="submit" disabled={isBusy}>
              {isSaving ? 'Sauvegarde...' : 'Sauvegarder'}
            </button>

            <button
              className="editer-produit__bouton-suppression"
              type="button"
              onClick={openDeleteDialog}
              disabled={isBusy}
            >
              Supprimer le produit
            </button>
          </div>
        </form>
      </section>
          {isDeleteDialogOpen &&
            createPortal(
              <div
                className="confirmation-suppression__overlay"
                onMouseDown={(event) => {
                  if (event.target === event.currentTarget && !isDeleting) {
                    setIsDeleteDialogOpen(false);
                  }
                }}
              >
                <div
                  className="confirmation-suppression"
                  role="dialog"
                  aria-modal="true"
                  aria-labelledby="confirmation-suppression__titre"
                  aria-describedby="confirmation-suppression__description"
                >
                  <div className="confirmation-suppression__icone" aria-hidden="true">
                    !
                  </div>

                  <h2 id="confirmation-suppression__titre">
                    Supprimer ce produit ?
                  </h2>

                  <p id="confirmation-suppression__description">
                    Tu es sur le point de supprimer <strong>{form.name}</strong>.
                    Cette action est irréversible.
                  </p>

                  <div className="confirmation-suppression__actions">
                    <button
                      type="button"
                      className="confirmation-suppression__annuler"
                      onClick={() => setIsDeleteDialogOpen(false)}
                      disabled={isDeleting}
                    >
                      Annuler
                    </button>

                    <button
                      type="button"
                      className="confirmation-suppression__confirmer"
                      onClick={() => {
                        console.log('BOUTON CLIQUÉ');
                        void handleDelete();
                      }}
                      disabled={isDeleting}
                    >
                      {isDeleting ? 'Suppression...' : 'Oui, supprimer'}
                    </button>
                  </div>
                </div>
              </div>,
              document.body,
            )}
    </main>
  );
}
