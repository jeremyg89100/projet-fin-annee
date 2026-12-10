import { Link } from 'react-router-dom';
import { PATHS } from '../../routes/paths';
import logo from '../../assets/logo.svg';

export function Footer() {
  return (
    <footer className="pied">
      <hr className="filet" />
      <div className="pied__marque">
        <Link to={PATHS.home} className="logo" aria-label="Accueil">
          <img src={logo} alt="Logo du site" className="logo__image" />
        </Link>
        <div>
          <p className="pied__nom">SteamCity</p>
          <p className="pied__slogan">Le dernier refuge</p>
        </div>
      </div>
      <ul className="pied__liens">
        <li>
          <Link to={PATHS.privacy}>Politiques de confidentialité</Link>
        </li>
        <li>
          <Link to={PATHS.contact}>Nous Contacter</Link>
        </li>
      </ul>
    </footer>
  );
}
