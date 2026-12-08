import { useState } from 'react';
import { useParams } from 'react-router-dom';
import { addCartItem } from '../../api/cartApi';
import { getProduct } from '../../api/productApi';
import { PageHeader } from '../../components/ui/PageHeader';
import { PriceTrendArrow } from '../../components/ui/PriceTrendArrow';
import { QuantityPicker } from '../../components/ui/QuantityPicker';
import { useAsyncData } from '../../hooks/useAsyncData';
import { getErrorMessage } from '../../utils/errors';
import { formatPrice } from '../../utils/format';
import type { CartItem } from '../../types/cart';
import '../../styles/pages/product-detail.css';

export function ProductDetailPage() {
  const { productId = '' } = useParams();
  const { data: product, error: loadError, isLoading } = useAsyncData(() => getProduct(productId), [productId]);

  const [quantity, setQuantity] = useState(1);
  const [isAdding, setIsAdding] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  if (isLoading) return <main className="contenu-page">Chargement du produit...</main>;
  if (!product) return <main className="contenu-page">{loadError ?? 'Produit introuvable.'}</main>;

  const isOutOfStock = product.stockQuantity === 0;

  const handleAddToCart = async () => {
    setMessage(null);
    setError(null);

    if (quantity > product.stockQuantity) {
      setError('La quantité demandée dépasse le stock disponible.');
      return;
    }

    setIsAdding(true);

    try {
      const cartItem: CartItem = {
        productId: productId,
        name: product.name,
        imageUrl: product.imageUrl ?? null,
        price: product.currentPrice,
        quantity,
        isActive: true,
      };

      await addCartItem(cartItem);

      setMessage('Produit ajouté au panier !');
    } catch (addError) {
      setError(getErrorMessage(addError, "Impossible d'ajouter ce produit au panier."));
    } finally {
      setIsAdding(false);
    }
  };

  return (
    <main className="contenu-page">
      <PageHeader eyebrow="Le dernier refuge" title={product.name} />

      <div className="contenu produit-detail">
        <section className="panneau rivete produit-detail__visuel">
          <span className="rivets" aria-hidden="true" />
          {product.imageUrl ? (
            <img className="produit-detail__image" src={product.imageUrl} alt={product.name} />
          ) : (
            <div className="image-vide produit-detail__image">Image du produit</div>
          )}
        </section>

        <section className="carte produit-detail__details" aria-labelledby="product-details-title">
          <h2 id="product-details-title" className="titre-carte">
            Détails
          </h2>
          <hr className="separateur" />

          <div className="produit-detail__ligne">
            <span className="produit-detail__prix prix-tendance">
              {formatPrice(product.currentPrice)}
              <PriceTrendArrow trend={product.trend} />
            </span>
            <span className="produit-detail__stock">Stock : {product.stockQuantity}</span>
          </div>

          <p className="produit-detail__description">{product.description || 'Aucune description disponible.'}</p>

          <hr className="separateur" />
          <p className="produit-detail__proprietes">Propriétés du produit</p>
          <hr className="separateur" />

          <div className="produit-detail__ligne">
            <span className="produit-detail__label">Quantité</span>
            <QuantityPicker value={quantity} onChange={setQuantity} />
          </div>

          {error && <p role="alert">{error}</p>}
          {message && <p role="status">{message}</p>}

          <button
            type="button"
            className="bouton bouton--plein bouton--large"
            onClick={handleAddToCart}
            disabled={isAdding || isOutOfStock}
          >
            {isAdding ? 'Ajout en cours...' : isOutOfStock ? 'Rupture de stock' : 'Ajouter au panier'}
          </button>
        </section>
      </div>
    </main>
  );
}
