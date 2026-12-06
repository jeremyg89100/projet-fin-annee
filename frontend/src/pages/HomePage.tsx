import { useState } from 'react';
import { Link } from 'react-router-dom';
import gear from '../assets/gear.svg';
import { ProductCard } from '../components/ui/ProductCard';
import { usePageTransition } from '../hooks/usePageTransition';
import { PATHS } from '../routes/paths';

interface ColonyLog {
  number: number;
  date: string;
  title: string;
  text: string;
}

const COLONY_LOGS: ColonyLog[] = [
  {
    number: 214,
    date: 'Jour 214 · 06:42',
    title: 'Les chaudières du secteur Est sont relancées',
    text: 'La pression est revenue à la normale. Les équipes de maintenance restent mobilisées jusqu’à l’aube.',
  },
  {
    number: 213,
    date: 'Jour 213 · 21:15',
    title: 'Arrivée d’un convoi de ravitaillement',
    text: 'Trois wagons de charbon et de pièces détachées ont franchi la porte nord. Inventaire en cours.',
  },
  {
    number: 212,
    date: 'Jour 212 · 14:03',
    title: 'Ouverture de la nouvelle boutique',
    text: 'Les premiers objets forgés par les artisans de la colonie sont disponibles dans les nouveautés.',
  },
];

/** Emplacements en attendant une route « nouveautés » côté backend. */
const NEW_PRODUCT_PLACEHOLDERS = ['1', '2', '3', '4', '5', '6'];

export function HomePage() {
  const navigateWithTransition = usePageTransition();
  const [logIndex, setLogIndex] = useState(0);
  const currentLog = COLONY_LOGS[logIndex];

  const showLog = (index: number) => setLogIndex((index + COLONY_LOGS.length) % COLONY_LOGS.length);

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

        <section className="hero panneau rivete journal" aria-label="Journal de la colonie">
          <span className="rivets" aria-hidden="true" />

          <div className="journal__entete">
            <span className="journal__voyant" aria-hidden="true" />
            <span>Journal de la colonie</span>
            <span className="journal__numero">Log {currentLog.number}</span>
          </div>

          <div className="journal__corps">
            <p className="journal__date">{currentLog.date}</p>
            <h3 className="journal__titre">{currentLog.title}</h3>
            <p className="journal__texte">{currentLog.text}</p>
          </div>

          <div className="journal__pied">
            <button type="button" className="journal__fleche" aria-label="Log précédent" onClick={() => showLog(logIndex - 1)}>
              ‹
            </button>
            <div className="journal__points">
              {COLONY_LOGS.map((log, index) => (
                <button
                  key={log.number}
                  type="button"
                  className={index === logIndex ? 'actif' : ''}
                  aria-label={`Afficher le log ${log.number}`}
                  onClick={() => showLog(index)}
                />
              ))}
            </div>
            <button type="button" className="journal__fleche" aria-label="Log suivant" onClick={() => showLog(logIndex + 1)}>
              ›
            </button>
          </div>
        </section>
      </div>

      <hr className="filet filet--section" />

      <section className="nouveautes">
        <h2 className="section-titre">Les nouveautés</h2>
        <div className="panneau rivete">
          <span className="rivets" aria-hidden="true" />
          <div className="grille-produits">
            {NEW_PRODUCT_PLACEHOLDERS.map((id) => (
              <ProductCard key={id} id={id} name="Nom" price="$$$" likes="9.3K" />
            ))}
          </div>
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
