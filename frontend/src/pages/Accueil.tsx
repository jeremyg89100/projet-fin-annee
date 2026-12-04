import { useState } from 'react'
import { Link } from 'react-router-dom'
import CarteProduit from '../components/CarteProduit.tsx'
import rouage from '../assets/rouage.svg'

const nouveautes = [1, 2, 3, 4, 5, 6];

const logs = [
  {
    numero: 214,
    date: "Jour 214 · 06:42",
    titre: "Les chaudières du secteur Est sont relancées",
    texte:
      "La pression est revenue à la normale. Les équipes de maintenance restent mobilisées jusqu’à l’aube.",
  },
  {
    numero: 213,
    date: "Jour 213 · 21:15",
    titre: "Arrivée d’un convoi de ravitaillement",
    texte:
      "Trois wagons de charbon et de pièces détachées ont franchi la porte nord. Inventaire en cours.",
  },
  {
    numero: 212,
    date: "Jour 212 · 14:03",
    titre: "Ouverture de la nouvelle boutique",
    texte:
      "Les premiers objets forgés par les artisans de la colonie sont disponibles dans les nouveautés.",
  },
];

type AccueilProps = {
  onNavigateToLogin?: () => void
  onNavigateToRegister?: () => void
}

export default function Accueil({ onNavigateToLogin, onNavigateToRegister }: AccueilProps) {
  const [index, setIndex] = useState(0)
  const log = logs[index]
  const precedent = () => setIndex((index - 1 + logs.length) % logs.length)
  const suivant = () => setIndex((index + 1) % logs.length)

  return (
    <main className="contenu-page">
      <div className="accueil-haut">
        <section className="intro">
          <img
            className="rouage"
            src={rouage}
            width={160}
            height={160}
            alt=""
          />
          <div className="intro__texte">
            <p className="intro__surtitre">Le dernier refuge</p>
            <h1 className="intro__titre">
              La colonie
              <br />
              reste debout.
            </h1>
          </div>
        </section>

        <section
          className="hero panneau rivete journal"
          aria-label="Journal de la colonie"
        >
          <span className="rivets" aria-hidden="true" />

          <div className="journal__entete">
            <span className="journal__voyant" aria-hidden="true" />
            <span>Journal de la colonie</span>
            <span className="journal__numero">Log {log.numero}</span>
          </div>

          <div className="journal__corps">
            <p className="journal__date">{log.date}</p>
            <h3 className="journal__titre">{log.titre}</h3>
            <p className="journal__texte">{log.texte}</p>
          </div>

          <div className="journal__pied">
            <button
              type="button"
              className="journal__fleche"
              aria-label="Log précédent"
              onClick={precedent}
            >
              
            </button>
            <div className="journal__points">
              {logs.map((l, i) => (
                <button
                  key={l.numero}
                  type="button"
                  className={i === index ? "actif" : ""}
                  aria-label={`Afficher le log ${l.numero}`}
                  onClick={() => setIndex(i)}
                />
              ))}
            </div>
            <button
              type="button"
              className="journal__fleche"
              aria-label="Log suivant"
              onClick={suivant}
            >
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
            {nouveautes.map((id) => (
              <CarteProduit
                key={id}
                id={String(id)}
                nom="Nom"
                prix="$$$"
                likes="9.3K"
              />
            ))}
          </div>
        </div>
        <div className="actions-page">
          <Link to="/produits" className="bouton bouton--plein">Voir tous les produits</Link>
          <Link to="/calendrier" className="bouton bouton--pointille">Voir l'agenda</Link>
        </div>
        {(onNavigateToLogin || onNavigateToRegister) && (
          <div className="actions-page">
            {onNavigateToLogin && (
              <button type="button" className="bouton bouton--contour" onClick={onNavigateToLogin}>
                Se connecter
              </button>
            )}
            {onNavigateToRegister && (
              <button type="button" className="bouton bouton--contour" onClick={onNavigateToRegister}>
                Créer un compte
              </button>
            )}
          </div>
        )}
      </section>
    </main>
  )
}
