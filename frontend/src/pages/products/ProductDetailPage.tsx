import { useState } from 'react';
import { useParams } from 'react-router-dom';
import { addCartItem, getCartQuantity } from '../../api/cartApi';
import { getProduct } from '../../api/productApi';
import { PageHeader } from '../../components/ui/PageHeader';
import { PriceTrendArrow } from '../../components/ui/PriceTrendArrow';
import { ProductImage } from '../../components/ui/ProductImage';
import { QuantityPicker } from '../../components/ui/QuantityPicker';
import { useAsyncData } from '../../hooks/useAsyncData';
import { getErrorMessage } from '../../utils/errors';
import { formatPrice } from '../../utils/format';
import { getProductImageUrl } from '../../utils/productImages';
import '../../styles/pages/product-detail.css';

export function ProductDetailPage() {
  const { productId = '' } = useParams();
  const { data: product, error: loadError, isLoading } = useAsyncData(() => getProduct(productId), [productId]);
  const { data: inCart, setData: setInCart } = useAsyncData(() => getCartQuantity(productId), [productId]);

  const [quantity, setQuantity] = useState(1);
  const [isAdding, setIsAdding] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  if (isLoading) return <main className="contenu-page">Chargement du produit...</main>;
  if (!product) return <main className="contenu-page">{loadError ?? 'Produit introuvable.'}</main>;

  const alreadyInCart = inCart ?? 0;
  /** Ce qu'on peut encore ajouter : le stock moins ce qui est déjà dans le panier. */
  const remaining = Math.max(0, product.stockQuantity - alreadyInCart);
  const isOutOfStock = product.stockQuantity === 0;
  const canAdd = remaining > 0;
  const selectedQuantity = Math.min(quantity, Math.max(1, remaining));

  const resolvedImageUrl = getProductImageUrl(product.name, product.imageUrl);

  const handleAddToCart = async () => {
    setMessage(null);
    setError(null);

    if (selectedQuantity > remaining) {
      setError('La quantité demandée dépasse le stock disponible.');
      return;
    }

    setIsAdding(true);
    try {
      await addCartItem({
        productId: product.id,
        name: product.name,
        imageUrl: product.imageUrl,
        price: product.currentPrice,
        quantity: selectedQuantity,
        isActive: true,
        stock: product.stockQuantity,
      });
      setInCart(() => alreadyInCart + selectedQuantity);
      setQuantity(1);
      setMessage('Produit ajouté au panier !');
    } catch (addError) {
      setError(getErrorMessage(addError, "Impossible d'ajouter ce produit au panier."));
    } finally {
      setIsAdding(false);
    }
  };

  const buttonLabel = isAdding
    ? 'Ajout en cours...'
    : isOutOfStock
      ? 'Rupture de stock'
      : !canAdd
        ? 'Stock maximum dans ton panier'
        : 'Ajouter au panier';

  return (
    <main className="contenu-page">
      <PageHeader eyebrow="Le dernier refuge" title={product.name} />

      <div className="contenu produit-detail">
        <section className="panneau rivete produit-detail__visuel">
          <span className="rivets" aria-hidden="true" />
          {resolvedImageUrl ? (
            <img className="produit-detail__image" src={resolvedImageUrl} alt={product.name} />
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
            <QuantityPicker
              value={selectedQuantity}
              onChange={setQuantity}
              max={remaining}
              disabled={!canAdd || isAdding}
            />
          </div>

          {alreadyInCart > 0 && (
            <p className="produit-detail__limite">
              Déjà {alreadyInCart} dans ton panier
              {canAdd ? ` : tu peux en ajouter ${remaining} au maximum.` : ' : tout le stock disponible y est.'}
            </p>
          )}
          {alreadyInCart === 0 && canAdd && selectedQuantity >= remaining && (
            <p className="produit-detail__limite">Tu as atteint le stock disponible ({product.stockQuantity}).</p>
          )}

          {error && <p role="alert">{error}</p>}
          {message && <p role="status">{message}</p>}

          <button
            type="button"
            className="bouton bouton--plein bouton--large"
            onClick={() => void handleAddToCart()}
            disabled={isAdding || !canAdd}
          >
            {buttonLabel}
          </button>
        </section>
      </div>
    </main>
  );
}