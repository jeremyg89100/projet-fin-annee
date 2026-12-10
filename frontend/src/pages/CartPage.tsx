import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { isApiError } from "../api/client";
import { validatePromoCode, type PromoCodePreview } from "../api/orderApi";
import { createCartCheckout } from "../api/stripeApi";
import { getToken } from "../api/tokenStorage";
import {
  getCartItems,
  removeCartItem,
  updateCartItemQuantity,
} from "../services/cartService";
import { PageHeader } from "../components/ui/PageHeader";
import { QuantityPicker } from "../components/ui/QuantityPicker";
import { useAsyncData } from "../hooks/useAsyncData";
import { PATHS } from "../routes/paths";
import type { CartItem } from "../types/cart";
import { getErrorMessage } from "../utils/errors";
import { formatPrice } from "../utils/format";
import "../styles/pages/cart.css";

function roundCurrency(amount: number): number {
  return Math.round(amount * 100) / 100;
}

function computeDiscountAmount(
  subtotal: number,
  discount: PromoCodePreview | null,
): number {
  if (!discount || subtotal <= 0) return 0;

  let rawDiscount = 0;
  if (discount.type === "PERCENTAGE") {
    rawDiscount = roundCurrency((subtotal * discount.amount) / 100);
  } else if (discount.type === "FIXED_AMOUNT") {
    rawDiscount = roundCurrency(discount.amount);
  }

  return Math.min(subtotal, Math.max(0, rawDiscount));
}

export function CartPage() {
  const {
    data: itemsData,
    error: loadError,
    isLoading,
    setData: setItems,
  } = useAsyncData(() => getCartItems(), []);
  const [promoCode, setPromoCode] = useState("");
  const [appliedDiscount, setAppliedDiscount] =
    useState<PromoCodePreview | null>(null);
  const [isUpdating, setIsUpdating] = useState(false);
  const [isCheckingOut, setIsCheckingOut] = useState(false);
  const [needsLogin, setNeedsLogin] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  // Débloque le bouton si l'utilisateur revient via le bouton précédent
  useEffect(() => {
    const resetCheckoutState = () => {
      setIsCheckingOut(false);
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === "visible") {
        setIsCheckingOut(false);
      }
    };

    window.addEventListener("pageshow", resetCheckoutState);
    document.addEventListener("visibilitychange", handleVisibilityChange);

    return () => {
      window.removeEventListener("pageshow", resetCheckoutState);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, []);

  const items = itemsData ?? [];
  const localSubtotal = roundCurrency(
    items.reduce((sum, item) => sum + item.price * item.quantity, 0),
  );
  const discountAmount = computeDiscountAmount(localSubtotal, appliedDiscount);
  const finalTotal = roundCurrency(localSubtotal - discountAmount);
  const hasInactiveItems = items.some((item) => !item.isActive);
  const isBusy = isUpdating || isCheckingOut;

  const runCartAction = async (
    action: () => Promise<CartItem[]>,
    successMessage?: string,
  ) => {
    setIsUpdating(true);
    setError(null);
    setMessage(null);
    setNeedsLogin(false);
    try {
      const nextItems = await action();
      setItems(() => nextItems);
      if (successMessage) setMessage(successMessage);
    } catch (actionError) {
      setError(getErrorMessage(actionError, "Une erreur est survenue."));
    } finally {
      setIsUpdating(false);
    }
  };

  const changeQuantity = (item: CartItem, quantity: number) => {
    if (!Number.isInteger(quantity) || quantity < 1 || isCheckingOut) return;

    if (item.stock !== undefined && quantity > item.stock) {
      setMessage(null);
      setError(
        `Stock maximum atteint pour « ${item.name} » : ${item.stock} disponible(s).`,
      );
      return;
    }

    void runCartAction(async () => {
      await updateCartItemQuantity(item.productId, quantity);
      return getCartItems();
    });
  };

  const removeItem = (productId: string) =>
    runCartAction(async () => {
      await removeCartItem(productId);
      return getCartItems();
    });

  const applyPromoCode = async () => {
    setError(null);
    setMessage(null);
    const trimmed = promoCode.trim();

    if (!trimmed) {
      setAppliedDiscount(null);
      setMessage("Code promo retiré.");
      return;
    }

    setIsUpdating(true);
    try {
      const discount = await validatePromoCode(trimmed);
      setAppliedDiscount(discount);
      setPromoCode(discount.code);
      setMessage(`Code promo "${discount.code}" appliqué.`);
    } catch (promoError) {
      setAppliedDiscount(null);
      setError(getErrorMessage(promoError, "Code promo invalide ou expiré."));
    } finally {
      setIsUpdating(false);
    }
  };

  const handleCheckout = async () => {
    if (isCheckingOut) return;

    setError(null);
    setMessage(null);
    setNeedsLogin(false);

    if (items.length === 0) {
      setError("Ton panier est vide.");
      return;
    }

    if (hasInactiveItems) {
      setError(
        "Retire les produits indisponibles de ton panier avant de passer commande.",
      );
      return;
    }

    if (!getToken()) {
      setNeedsLogin(true);
      setError(
        "Tu dois être connecté pour passer commande (ton panier est conservé).",
      );
      return;
    }

    const effectivePromoCode =
      appliedDiscount?.code || promoCode.trim() || undefined;

    setIsCheckingOut(true);
    try {
      const session = await createCartCheckout(items, effectivePromoCode);

      if (!session.url || !session.url.startsWith("https://")) {
        throw new Error("URL de paiement Stripe invalide reçue du serveur.");
      }

      window.location.assign(session.url);
    } catch (checkoutError) {
      if (isApiError(checkoutError, 401)) {
        setNeedsLogin(true);
        setError(
          "Ta session a expiré. Reconnecte-toi pour finaliser ta commande (ton panier est conservé).",
        );
      } else {
        setError(
          getErrorMessage(
            checkoutError,
            "Impossible de démarrer le paiement Stripe.",
          ),
        );
      }
      setIsCheckingOut(false);
    }
  };

  const displayedError = error ?? loadError;

  return (
    <main className="contenu-page">
      <PageHeader title="Panier" />

      <div className="contenu panier">
        <section
          className="carte panier__articles"
          aria-labelledby="cart-items-title"
        >
          <h2 id="cart-items-title" className="titre-carte">
            Articles
          </h2>
          <hr className="separateur" />

          {isLoading && <p>Chargement du panier...</p>}
          {displayedError && <p role="alert">{displayedError}</p>}
          {message && <p role="status">{message}</p>}

          {!isLoading && items.length === 0 && (
            <p className="panier__vide">Ton panier est vide.</p>
          )}

          <ul className="panier__liste">
            {items.map((item) => (
              <li key={item.productId} className="panier__article">
                {item.imageUrl ? (
                  <img
                    className="panier__miniature"
                    src={item.imageUrl}
                    alt={item.name}
                  />
                ) : (
                  <div
                    className="image-vide panier__miniature"
                    aria-hidden="true"
                  />
                )}

                <div className="panier__infos">
                  <p className="panier__nom">{item.name}</p>
                  {!item.isActive && <p>Ce produit n'est plus disponible.</p>}
                  {item.stock !== undefined && item.quantity >= item.stock && (
                    <p className="panier__limite">
                      Stock maximum atteint ({item.stock}).
                    </p>
                  )}

                  <div className="panier__ligne">
                    <QuantityPicker
                      value={item.quantity}
                      onChange={(quantity) => changeQuantity(item, quantity)}
                      max={item.stock}
                      disabled={isBusy}
                    />
                    <span className="panier__prix">
                      {formatPrice(item.price)}
                    </span>
                  </div>

                  <button
                    type="button"
                    className="panier__retirer"
                    onClick={() => removeItem(item.productId)}
                    disabled={isBusy}
                  >
                    Retirer du panier
                  </button>
                </div>
              </li>
            ))}
          </ul>
        </section>

        <aside
          className="carte panier__recap"
          aria-labelledby="cart-summary-title"
        >
          <h2 id="cart-summary-title" className="titre-carte">
            Récapitulatif
          </h2>
          <hr className="separateur" />

          <dl className="panier__lignes">
            <div>
              <dt>Sous-total</dt>
              <dd>{formatPrice(localSubtotal)}</dd>
            </div>
            {appliedDiscount && (
              <>
                <div>
                  <dt>Code promo</dt>
                  <dd>{appliedDiscount.code}</dd>
                </div>
                <div>
                  <dt>Réduction</dt>
                  <dd>- {formatPrice(discountAmount)}</dd>
                </div>
              </>
            )}
          </dl>

          <div className="panier__total">
            <p className="panier__total-ligne">
              <span>Total</span>
              <span>{formatPrice(finalTotal)}</span>
            </p>

            <label htmlFor="promo-code" className="panier__promo-label">
              Code Promo
            </label>
            <input
              id="promo-code"
              className="panier__promo"
              type="text"
              value={promoCode}
              onChange={(event) => {
                setPromoCode(event.target.value);
                if (appliedDiscount) {
                  setAppliedDiscount(null);
                }
              }}
              placeholder="Code promo"
            />
            <button
              type="button"
              className="panier__appliquer"
              onClick={() => void applyPromoCode()}
              disabled={items.length === 0 || isBusy}
            >
              Appliquer
            </button>
          </div>

          {displayedError && <p role="alert">{displayedError}</p>}

          {needsLogin && (
            <Link
              to={PATHS.login}
              className="bouton bouton--contour bouton--large"
            >
              Se connecter
            </Link>
          )}

          <button
            type="button"
            className="bouton bouton--plein bouton--large"
            onClick={() => void handleCheckout()}
            disabled={items.length === 0 || isBusy || hasInactiveItems}
          >
            {isCheckingOut
              ? "Redirection vers Stripe..."
              : "Passer la commande"}
          </button>
        </aside>

        <Link
          to={PATHS.products}
          className="bouton bouton--pointille panier__retour"
        >
          Retour à la boutique
        </Link>
      </div>
    </main>
  );
}
