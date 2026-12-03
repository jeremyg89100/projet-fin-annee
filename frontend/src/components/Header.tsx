import { useState } from 'react'
import { Link } from 'react-router-dom'
import BoutonDeconnexion from './BoutonDeconnexion'

const liens = [
  { vers: '/', texte: 'Accueil' },
  { vers: '/produits', texte: 'Produits' },
  { vers: '/panier', texte: 'Panier' },
  { vers: '/calendrier', texte: 'Agenda' },
  { vers: '/contact', texte: 'Contact' },
  { vers: '/chat', texte: 'Chat admin' },
  { vers: '/connexion', texte: 'Connexion' },
  { vers: '/inscription', texte: 'Créer un compte' },
  { vers: '/compte', texte: 'Mon compte' },
  { vers: '/admin', texte: 'Administration' },
]

export default function Header() {
  const [ouvert, setOuvert] = useState(false)

  return (
    <>
      <header className="en-tete">
        <Link to="/" className="logo" aria-label="Accueil">Logo</Link>
        <div className="menu-conteneur">
          <button
            className="menu"
            type="button"
            aria-expanded={ouvert}
            onClick={() => setOuvert(!ouvert)}
          >
            menu déroulant
            <svg width="10" height="10" viewBox="0 0 10 10" aria-hidden="true">
              <path d={ouvert ? 'M1 7l4-4 4 4' : 'M1 3l4 4 4-4'} fill="none" stroke="#daa078" strokeWidth="1.4" />
            </svg>
          </button>
          {ouvert && (
            <nav className="menu-liste">
              {liens.map((lien) => (
                <Link key={lien.vers} to={lien.vers} onClick={() => setOuvert(false)}>
                  {lien.texte}
                </Link>
              ))}
              <BoutonDeconnexion className="deconnexion__menu" onDeconnecte={() => setOuvert(false)} />
            </nav>
          )}
        </div>
      </header>
      <hr className="filet" />
    </>
  )
}