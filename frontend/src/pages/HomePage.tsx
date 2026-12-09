import { useState } from 'react';
import { Link } from 'react-router-dom';
import { getLatestProducts } from '../api/homeApi';
import { getPublicLogs } from '../api/publicLogApi';
import gear from '../assets/gear.svg';
import { ProductCard } from '../components/ui/ProductCard';
import { useAsyncData } from '../hooks/useAsyncData';
import { usePageTransition } from '../hooks/usePageTransition';
import { PATHS } from '../routes/paths';
import { formatPrice } from '../utils/format';

/** Nombre de logs récents affichés dans le carrousel du journal. */
const MAX_DISPLAYED_LOGS = 8;

const logDateFormatter = new Intl.DateTimeFormat('fr-FR', {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
});

/** « 8 décembre 2026 · 14:06 » (ou la valeur brute si la date est illisible). */
function formatLogDate(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return logDateFormatter.format(date).replace(' à ', ' · ');
}

export function HomePage() {
  const navigateWithTransition = usePageTransition();
  const { data: allLogs, error: logsError, isLoading: isLoadingLogs } = useAsyncData(getPublicLogs, []);
  const { data: latestProducts, error: productsError, isLoading: isLoadingProducts } = useAsyncData(
    getLatestProducts,
    [],
  );
  const [logIndex, setLogIndex] = useState(0);

  const logs = (allLogs ?? []).slice(0, MAX_DISPLAYED_LOGS);
  const totalLogs = allLogs?.length ?? 0;
  const currentIndex = logs.length > 0 ? logIndex % logs.length : 0;
  const currentLog = logs[currentIndex];

  const showLog = (index: number) => setLogIndex((index + logs.length) % logs.length);

  return (
    <main className="contenu-page">
      <div className="accueil-haut">
        <section className="intro">
          <img className="rouage" src={gear} width={160} height={160} alt="" />
          <div className="intro__texte">
            <p className="intro__surtitre">Le dernier refuge</p>
            <h1 className="intro__titre">
              La colonie
              <br />
              reste debout.
            </h1>
          </div>
        </section>

        <section className="hero panneau rivete journal" aria-label="Journal de la colonie" aria-live="polite">
          <span className="rivets" aria-hidden="true" />

          <div className="journal__entete">
            <span className="journal__voyant" aria-hidden="true" />
            <span>Journal de la colonie</span>
            {currentLog && <span className="journal__numero">Log {totalLogs - currentIndex}</span>}
          </div>

          <div className="journal__corps">
            {isLoadingLogs && <p className="journal__texte">Réception des transmissions…</p>}

            {!isLoadingLogs && logsError && <p className="journal__texte">{logsError}</p>}

            {!isLoadingLogs && !logsError && !currentLog && (
              <p className="journal__texte">Aucune transmission pour le moment.</p>
            )}

            {currentLog && (
              <>
                <p className="journal__date">
                  <time dateTime={currentLog.date}>{formatLogDate(currentLog.date)}</time>
                </p>
                <p className="journal__titre">{currentLog.message}</p>
              </>
            )}
          </div>

          {logs.length > 1 && (
            <div className="journal__pied">
              <button
                type="button"
                className="journal__fleche"
                aria-label="Log précédent"
                onClick={() => showLog(currentIndex - 1)}
              >
                ‹
              </button>
              <div className="journal__points">
                {logs.map((log, index) => (
                  <button
                    key={`${log.date}-${index}`}
                    type="button"
                    className={index === currentIndex ? 'actif' : ''}
                    aria-label={`Afficher le log ${totalLogs - index}`}
                    aria-current={index === currentIndex}
                    onClick={() => showLog(index)}
                  />
                ))}
              </div>
              <button
                type="button"
                className="journal__fleche"
                aria-label="Log suivant"
                onClick={() => showLog(currentIndex + 1)}
              >
                ›
              </button>
            </div>
          )}
        </section>
      </div>

      <hr className="filet filet--section" />

      <section className="nouveautes">
        <h2 className="section-titre">Les nouveautés</h2>
        <div className="panneau rivete">
          <span className="rivets" aria-hidden="true" />
          {isLoadingProducts && <p className="nouveautes__message">Chargement des nouveautés…</p>}

          {!isLoadingProducts && productsError && (
            <p className="nouveautes__message" role="alert">
              {productsError}
            </p>
          )}

          {!isLoadingProducts && !productsError && latestProducts?.length === 0 && (
            <p className="nouveautes__message">Aucun produit pour le moment.</p>
          )}

          {latestProducts && latestProducts.length > 0 && (
            <div className="grille-produits">
              {latestProducts.map((product) => (
                <ProductCard
                  key={product.id}
                  id={product.id}
                  name={product.name}
                  price={formatPrice(product.price)}
                  trend={product.trend}
                  likes={product.likes}
                />
              ))}
            </div>
          )}
        </div>

        <div className="actions-page">
          <Link to={PATHS.products} className="bouton bouton--plein">
            Voir tous les produits
          </Link>
          <Link to={PATHS.calendar} className="bouton bouton--pointille">
            Voir l'agenda
          </Link>
        </div>

        <div className="actions-page">
          <button type="button" className="bouton bouton--contour" onClick={() => navigateWithTransition(PATHS.login)}>
            Se connecter
          </button>
          <button type="button" className="bouton bouton--contour" onClick={() => navigateWithTransition(PATHS.register)}>
            Créer un compte
          </button>
        </div>
      </section>
    </main>
  );
}
