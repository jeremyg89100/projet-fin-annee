import { useState, type ChangeEvent, type FormEvent } from "react";
import { PageHeader } from "../../components/ui/PageHeader";
import { createProduct, uploadProductImage } from "../../api/productApi";
import type { ProductCreate } from "../../types/product";
import "../../styles/pages/admin-add-product.css";

const MAX_IMAGE_SIZE = 5 * 1024 * 1024;
const ACCEPTED_TYPES = ["image/jpeg", "image/png", "image/webp"];

export function AdminAddProductPage() {
  const [isSaved, setIsSaved] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [imageFile, setImageFile] = useState<File | null>(null);

  const handleImageChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0] ?? null;
    event.target.value = ""; // permet de re-sélectionner le même fichier
    if (!file) return;

    if (!ACCEPTED_TYPES.includes(file.type)) {
      setError("Format non supporté (JPG, PNG ou WebP).");
      return;
    }
    if (file.size > MAX_IMAGE_SIZE) {
      setError("L'image ne doit pas dépasser 5 Mo.");
      return;
    }

    setError(null);
    setImageFile(file);
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    setIsSaved(false);
    setError(null);
    setIsLoading(true);

    const form = event.currentTarget;
    const formData = new FormData(form);

    try {
      const imageUrl = imageFile ? await uploadProductImage(imageFile) : null;

      const product: ProductCreate = {
        name: String(formData.get("name") ?? "").trim(),
        currentPrice: Number(formData.get("price")),
        stockQuantity: Number(formData.get("quantity")),
        description: String(formData.get("description") ?? "").trim() || null,
        imageUrl,
        type: "AUTRE",
      };

      await createProduct(product);

      setIsSaved(true);
      setImageFile(null);
      form.reset();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Une erreur est survenue lors de la création du produit.",
      );
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <main className="contenu-page">
      <PageHeader title="Ajouter un produit" />

      <div className="contenu">
        <form className="carte rivete ajout-produit" onSubmit={handleSubmit}>
          <span className="rivets" aria-hidden="true" />

          <div className="champ champ--clair">
            <label htmlFor="new-product-name">Nom</label>
            <input
              id="new-product-name"
              name="name"
              type="text"
              maxLength={100}
              required
            />
          </div>

          <div className="ajout-produit__ligne">
            <div className="champ champ--clair">
              <label htmlFor="new-product-quantity">Quantité</label>
              <input
                id="new-product-quantity"
                name="quantity"
                type="number"
                min={0}
                step={1}
                defaultValue={1}
                required
              />
            </div>

            <div className="champ champ--clair ajout-produit__prix">
              <label htmlFor="new-product-price">Prix</label>
              <input
                id="new-product-price"
                name="price"
                type="number"
                min={0}
                step="0.01"
                required
              />
              <span aria-hidden="true">€</span>
            </div>
          </div>

          <div className="champ champ--clair">
            <label htmlFor="new-product-description">Description</label>
            <textarea
              id="new-product-description"
              name="description"
              placeholder="Ajouter la description de votre produit..."
            />
          </div>

          <div className="champ">
            <span className="ajout-produit__label">Image</span>
            <label
              htmlFor="new-product-image"
              className="ajout-produit__fichier"
            >
              {imageFile?.name ?? "Choisir un fichier…"}
            </label>
            <input
              id="new-product-image"
              className="sr-only"
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={handleImageChange}
            />
          </div>

          {error && (
            <p className="ajout-produit__erreur" role="alert">
              {error}
            </p>
          )}

          {isSaved && (
            <p className="ajout-produit__ok" role="status">
              Produit sauvegardé.
            </p>
          )}

          <button
            type="submit"
            className="bouton bouton--pointille ajout-produit__bouton"
            disabled={isLoading}
          >
            {isLoading ? "Enregistrement..." : "Sauvegarder"}
          </button>
        </form>
      </div>
    </main>
  );
}
