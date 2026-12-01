import { useState } from 'react'
import rouage from '../assets/rouage.svg'
import coeur from '../assets/coeur.svg'

const nouveautes = [1, 2, 3, 4, 5, 6]

const logs = [
  {
    numero: 214,
    date: 'Jour 214 · 06:42',
    titre: 'Les chaudières du secteur Est sont relancées',
    texte: 'La pression est revenue à la normale. Les équipes de maintenance restent mobilisées jusqu’à l’aube.',
  },
  {
    numero: 213,
    date: 'Jour 213 · 21:15',
    titre: 'Arrivée d’un convoi de ravitaillement',
    texte: 'Trois wagons de charbon et de pièces détachées ont franchi la porte nord. Inventaire en cours.',
  },
  {
    numero: 212,
    date: 'Jour 212 · 14:03',
    titre: 'Ouverture de la nouvelle boutique',
    texte: 'Les premiers objets forgés par les artisans de la colonie sont disponibles dans les nouveautés.',
  },
]

export default function Accueil() {
  const [index, setIndex] = useState(0)
  const log = logs[index]
  const precedent = () => setIndex((index - 1 + logs.length) % logs.length)
  const suivant = () => setIndex((index + 1) % logs.length)

  return (
    <div className="page">
      <header className="en-tete">
        <div className="logo">Logo</div>
        <button className="menu" type="button">
          menu déroulant
          <svg width="10" height="10" viewBox="0 0 10 10" aria-hidden="true">
            <path d="M5 1 9 5 5 9 1 5Z" fill="#daa078" />
          </svg>
        </button>
      </header>
      <hr className="filet" />

      <div className="accueil-haut">
        <section className="intro">
          <img className="rouage" src={rouage} width={160} height={160} alt="" />
          <div className="intro__texte">
            <p className="intro__surtitre">Le dernier refuge</p>
            <h1 className="intro__titre">La colonie<br />reste debout.</h1>
          </div>
        </section>

        <section className="hero panneau rivete journal" aria-label="Journal de la colonie">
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
            <button type="button" className="journal__fleche" aria-label="Log précédent" onClick={precedent}>‹</button>
            <div className="journal__points">
              {logs.map((l, i) => (
                <button
                  key={l.numero}
                  type="button"
                  className={i === index ? 'actif' : ''}
                  aria-label={`Afficher le log ${l.numero}`}
                  onClick={() => setIndex(i)}
                />
              ))}
            </div>
            <button type="button" className="journal__fleche" aria-label="Log suivant" onClick={suivant}>›</button>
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
              <article key={id} className="produit">
                <div className="produit__image">
                  <span className="produit__likes">
                    <img src={coeur} width={22} height={20} alt="" />
                    9.3K
                  </span>
                </div>
                <p className="produit__infos">
                  <span className="produit__nom">Nom</span>
                  <span className="produit__prix">$$$</span>
                </p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <footer className="pied">
        <hr className="filet" />
        <div className="pied__marque">
          <div className="logo">Logo</div>
          <div>
            <p className="pied__nom">La Colonie</p>
            <p className="pied__slogan">Le dernier refuge</p>
          </div>
        </div>
        <ul className="pied__liens">
          <li>Politiques de confidentialité</li>
          <li>Nous Contacter</li>
        </ul>
      </footer>
    </div>
  )
}