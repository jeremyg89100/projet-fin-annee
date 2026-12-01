import { Link } from 'react-router-dom'

export default function Footer() {
  return (
    <footer className="pied">
      <hr className="filet" />
      <div className="pied__marque">
        <Link to="/" className="logo" aria-label="Accueil">Logo</Link>
        <div>
          <p className="pied__nom">La Colonie</p>
          <p className="pied__slogan">Le dernier refuge</p>
        </div>
      </div>
      <ul className="pied__liens">
        <li><Link to="/confidentialite">Politiques de confidentialité</Link></li>
        <li><Link to="/contact">Nous Contacter</Link></li>
      </ul>
    </footer>
  )
}
