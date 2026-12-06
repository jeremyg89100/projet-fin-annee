import { useState } from 'react';
import { Link } from 'react-router-dom';
import { calculateCartTotals, getCartItems, removeCartItem, updateCartItemQuantity } from '../api/cartApi';
import { PageHeader } from '../components/ui/PageHeader';
import { QuantityPicker } from '../components/ui/QuantityPicker';
import { useAsyncData } from '../hooks/useAsyncData';
import { PATHS } from '../routes/paths';
import type { CartItem, CartTotals } from '../types/cart';
import { getErrorMessage } from '../utils/errors';
import { formatPrice } from '../utils/format';
import '../styles/pages/cart.css';

interface CartState {
  items: CartItem[];
  totals: CartTotals | null;
}

/** Récupère les totaux calculés par le serveur (TVA, réduction) pour une liste d'articles. */
async function withTotals(items: CartItem[], promoCode?: string): Promise<CartState> {
  const totals = items.length > 0 ? await calculateCartTotals(items, promoCode) : null;
  return { items, totals };
}

export function CartPage() {
  const { data: cart, error: loadError, isLoading, setData: setCart } = useAsyncData(
    async () => withTotals(await getCartItems()),
    [],
  );
  const [promoCode, setPromoCode] = useState('');
  const [isUpdating, setIsUpdating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const items = cart?.items ?? [];
  const totals = cart?.totals ?? null;
  const localSubtotal = items.reduce((sum, item) => sum + item.price * item.quantity, 0);

  /** Lance une action sur le panier puis remplace son contenu par la réponse. */
  const runCartAction = async (action: () => Promise<CartState>, successMessage?: string) => {
    setIsUpdating(true);
    setError(null);
    setMessage(null);
    try {
      const nextCart = await action();
      setCart(() => nextCart);
      if (successMessage) setMessage(successMessage);
    } catch (actionError) {
      setError(getErrorMessage(actionError, 'Une erreur est survenue.'));
    } finally {
      setIsUpdating(false);
    }
  };

  const changeQuantity = (productId: string, quantity: number) => {
    if (!Number.isInteger(quantity) || quantity < 1) return;
    void runCartAction(async () => withTotals(await updateCartItemQuantity(productId, quantity), promoCode.trim()));
  };

  const removeItem = (productId: string) =>
    runCartAction(async () => withTotals(await removeCartItem(productId), promoCode.trim()));

  const applyPromoCode = () => runCartAction(() => withTotals(items, promoCode.trim()), 'Code promo vérifié.');

  const displayedError = error ?? loadError;

  return (
    <main className="contenu-page">
      <PageHeader title="Panier" />

      <div className="contenu panier">
        <section className="carte panier__articles" aria-labelledby="cart-items-title">
          <h2 id="cart-items-title" className="titre-carte">
            Articles
          </h2>
          <hr className="separateur" />

          {isLoading && <p>Chargement du panier...</p>}
          {displayedError && <p role="alert">{displayedError}</p>}
          {message && <p>{message}</p>}

          {!isLoading && items.length === 0 && <p className="panier__vide">Ton panier est vide.</p>}

          <ul className="panier__liste">
            {items.map((item) => (
              <li key={item.productId} className="panier__article">
                {item.imageUrl ? (
                  <img className="panier__miniature" src={item.imageUrl} alt={item.name} />
                ) : (
                  <div className="image-vide panier__miniature" aria-hidden="true" />
                )}

                <div className="panier__infos">
                  <p className="panier__nom">{item.name}</p>
                  {!item.isActive && <p>Ce produit n'est plus disponible.</p>}

                  <div className="panier__ligne">
                    <QuantityPicker value={item.quantity} onChange={(quantity) => changeQuantity(item.productId, quantity)} />
                    <span className="panier__prix">{formatPrice(item.price)}</span>
                  </div>

                  <button
                    type="button"
                    className="panier__retirer"
                    onClick={() => removeItem(item.productId)}
                    disabled={isUpdating}
                  >
                    Retirer du panier
                  </button>
                </div>
              </li>
            ))}
          </ul>
        </section>

        <aside className="carte panier__recap" aria-labelledby="cart-summary-title">
          <h2 id="cart-summary-title" className="titre-carte">
            Récapitulatif
          </h2>
          <hr className="separateur" />

          <dl className="panier__lignes">
            <div>
              <dt>Sous-total</dt>
              <dd>{formatPrice(totals?.subtotalExclTax ?? localSubtotal)}</dd>
            </div>
            {totals?.totalVat !== undefined && (
              <div>
                <dt>TVA</dt>
                <dd>{formatPrice(totals.totalVat)}</dd>
              </div>
            )}
            {totals?.discountAmount !== undefined && (
              <div>
                <dt>Réduction</dt>
                <dd>- {formatPrice(totals.discountAmount)}</dd>
              </div>
            )}
          </dl>

          <div className="panier__total">
            <p className="panier__total-ligne">
              <span>Total</span>
              <span>{formatPrice(totals?.finalTotalInclTax ?? localSubtotal)}</span>
            </p>

            <label htmlFor="promo-code" className="panier__promo-label">
              Code Promo
            </label>
            <input
              id="promo-code"
              className="panier__promo"
              type="text"
              placeholder="..."
              value={promoCode}
              onChange={(event) => setPromoCode(event.target.value)}
            />
            <button type="button" className="panier__appliquer" onClick={applyPromoCode} disabled={items.length === 0}>
              Appliquer
            </button>
          </div>

          <button type="button" className="bouton bouton--plein bouton--large" disabled={items.length === 0}>
            Passer la commande
          </button>
        </aside>

        <Link to={PATHS.products} className="bouton bouton--pointille panier__retour">
          Retour à la boutique
        </Link>
      </div>
    </main>
  );
}
