import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useCurrentUser } from '../../hooks/useCurrentUser';
import { PATHS } from '../../routes/paths';
import type { UserRole } from '../../types/auth';
import { LogoutButton } from '../ui/LogoutButton';

interface MenuLink {
  to: string;
  label: string;
  /** Visible uniquement pour ces rôles. */
  roles?: UserRole[];
  /** Visible uniquement connecté (`true`) ou déconnecté (`false`). */
  loggedIn?: boolean;
}

const MENU_LINKS: MenuLink[] = [
  { to: PATHS.home, label: 'Accueil' },
  { to: PATHS.products, label: 'Produits' },
  { to: PATHS.cart, label: 'Panier' },
  { to: PATHS.calendar, label: 'Agenda' },
  { to: PATHS.contact, label: 'Contact' },
  { to: PATHS.chat, label: 'Chat admin', roles: ['EDITOR', 'ADMIN'] },
  { to: PATHS.login, label: 'Connexion', loggedIn: false },
  { to: PATHS.register, label: 'Créer un compte', loggedIn: false },
  { to: PATHS.account, label: 'Mon compte', loggedIn: true },
  { to: PATHS.admin, label: 'Administration', roles: ['ADMIN'] },
];

export function Header() {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const { isLoggedIn, hasRole } = useCurrentUser();

  const visibleLinks = MENU_LINKS.filter((link) => {
    if (link.roles) return hasRole(link.roles);
    if (link.loggedIn !== undefined) return link.loggedIn === isLoggedIn;
    return true;
  });

  const closeMenu = () => setIsMenuOpen(false);

  return (
    <>
      <header className="en-tete">
        <Link to={PATHS.home} className="logo" aria-label="Accueil">
          Logo
        </Link>
        <div className="menu-conteneur">
          <button className="menu" type="button" aria-expanded={isMenuOpen} onClick={() => setIsMenuOpen(!isMenuOpen)}>
            menu déroulant
            <svg width="10" height="10" viewBox="0 0 10 10" aria-hidden="true">
              <path d={isMenuOpen ? 'M1 7l4-4 4 4' : 'M1 3l4 4 4-4'} fill="none" stroke="#daa078" strokeWidth="1.4" />
            </svg>
          </button>
          {isMenuOpen && (
            <nav className="menu-liste">
              {visibleLinks.map((link) => (
                <Link key={link.to} to={link.to} onClick={closeMenu}>
                  {link.label}
                </Link>
              ))}
              {isLoggedIn && <LogoutButton className="deconnexion__menu" onLoggedOut={closeMenu} />}
            </nav>
          )}
        </div>
      </header>
      <hr className="filet" />
    </>
  );
}
