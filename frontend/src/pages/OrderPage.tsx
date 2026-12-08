import { useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { getUserOrderById } from '../api/orderApi';
import { useAsyncData } from '../hooks/useAsyncData';
import { useCurrentUser } from '../hooks/useCurrentUser';
import { useUnauthorizedRedirect } from '../hooks/useUnauthorizedRedirect';
import { formatDate, formatPrice } from '../utils/format';
import '../styles/pages/order.css';

export function OrderPage() {
  const { orderId } = useParams<{ orderId: string }>();
  const { user } = useCurrentUser();
  const redirectIfUnauthorized = useUnauthorizedRedirect();

  const userId = user?.id;
  const hasRequiredParams = Boolean(userId && orderId);

  const { data: order, error, isLoading } = useAsyncData(
    () => {
      if (!userId || !orderId) {
        return Promise.reject(new Error('Identifiant utilisateur ou commande manquant.'));
      }
      return getUserOrderById(userId, orderId);
    },
    [userId, orderId],
  );

  useEffect(() => {
    if (error) {
      redirectIfUnauthorized(error);
    }
  }, [error, redirectIfUnauthorized]);

  if (!hasRequiredParams) {
    return (
      <main className="commande-page">
        <p className="commande-message commande-error">
          Impossible d'afficher cette commande : utilisateur non connecté ou identifiant invalide.
        </p>
      </main>
    );
  }

  if (isLoading) {
    return (
      <main className="commande-page">
        <p className="commande-message">Chargement de la commande...</p>
      </main>
    );
  }

  if (!order) {
    return (
      <main className="commande-page">
        <p className="commande-message commande-error">{error ?? 'Commande introuvable.'}</p>
      </main>
    );
  }

  return (
    <main className="commande-page">
      <div className="commande-shell">
        <h1 className="commande-title">Commande #{order.orderNumber ?? order.id}</h1>

        <section className="commande-card">
          <div className="commande-products">
            {order.items.map((item) => (
              <article className="commande-product" key={item.id}>
                <h2>{item.name}</h2>
                <div className="commande-product-details">
                  <p>
                    <span>Quantité :</span>
                    <strong>{item.quantity}</strong>
                  </p>
                  <p>
                    <span>Prix :</span>
                    <strong>{formatPrice(item.price)}</strong>
                  </p>
                </div>
              </article>
            ))}
          </div>

          <section className="commande-promo">
            <h2>Code de promo utilisé</h2>
            <p>{order.promoCode ?? 'Aucun code promo'}</p>
          </section>

          <section className="commande-payment">
            <h2>Moyen de paiement utilisé</h2>
            <span>{order.paymentMethod}</span>
          </section>

          <div className="commande-total">
            <strong>Total</strong>
            <strong>{formatPrice(order.total)}</strong>
          </div>

          <div className="commande-meta">
            <p>
              <span>Client :</span>
              <strong>
                {order.customer.firstName} {order.customer.lastName}
              </strong>
            </p>
            <p>
              <span>Commandé le :</span>
              <strong>{formatDate(order.createdAt)}</strong>
            </p>
          </div>
        </section>
      </div>
    </main>
  );
}