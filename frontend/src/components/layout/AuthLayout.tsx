import { useId, useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ChevronDown } from 'lucide-react';
import { usePageTransition } from '../../hooks/usePageTransition';
import { PATHS } from '../../routes/paths';

interface AuthMenuItem {
  label: string;
  to: string;
}

interface AuthLayoutProps {
  /** Partie gauche : titre de la page et illustration. */
  hero: ReactNode;
  /** Partie droite : le formulaire. */
  children: ReactNode;
  /** Page ouverte au clic sur le logo. */
  logoTarget?: string;
  /** Liens du menu déroulant (aucun menu si vide). */
  menuItems?: AuthMenuItem[];
  withFooter?: boolean;
}

/** Mise en page plein écran des pages de connexion, inscription et récupération du compte. */
export function AuthLayout({ hero, children, logoTarget = PATHS.home, menuItems = [], withFooter = false }: AuthLayoutProps) {
  const navigateWithTransition = usePageTransition();
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const menuId = useId();

  const goTo = (path: string) => {
    setIsMenuOpen(false);
    navigateWithTransition(path);
  };

  return (
    <div className="colony-auth-page">
      <div className="colony-auth-shell">
        <header className="colony-header">
          <a
            href={logoTarget}
            className="colony-brand-link"
            aria-label="Retour à l'accueil — La Colonie"
            onClick={(event) => {
              event.preventDefault();
              goTo(logoTarget);
            }}
          >
            <span className="colony-logo" aria-hidden="true">
              Logo
            </span>
            <span className="colony-brand-link__text">
              <span className="colony-brand-link__title">La Colonie</span>
              <span className="colony-brand-link__sub">Le dernier refuge</span>
            </span>
          </a>

          {menuItems.length > 0 && (
            <div className="colony-menu">
              <button
                type="button"
                className="colony-menu__trigger"
                aria-expanded={isMenuOpen}
                aria-haspopup="menu"
                aria-controls={menuId}
                aria-label="Ouvrir le menu déroulant de navigation"
                onClick={() => setIsMenuOpen((open) => !open)}
              >
                <span>menu déroulant</span>
                <ChevronDown
                  size={18}
                  aria-hidden="true"
                  className={`colony-menu__chevron ${isMenuOpen ? 'colony-menu__chevron--open' : ''}`}
                />
              </button>

              {isMenuOpen && (
                <nav id={menuId} className="colony-menu__panel" aria-label="Navigation principale">
                  {menuItems.map((item) => (
                    <a
                      key={item.to}
                      href={item.to}
                      className="colony-menu__item"
                      onClick={(event) => {
                        event.preventDefault();
                        goTo(item.to);
                      }}
                    >
                      {item.label}
                    </a>
                  ))}
                </nav>
              )}
            </div>
          )}
        </header>

        <hr className="colony-divider" />

        <main className="colony-main">
          {hero}
          <div className="colony-form-column">{children}</div>
        </main>

        {withFooter && (
          <footer className="colony-footer">
            <hr className="colony-divider" />

            <div className="colony-footer__inner">
              <div className="colony-footer__brand">
                <span className="colony-logo colony-logo--small" aria-hidden="true">
                  Logo
                </span>
                <div>
                  <p className="colony-footer__name">La Colonie</p>
                  <p className="colony-footer__tagline">Le dernier refuge</p>
                </div>
              </div>

              <nav className="colony-footer__links" aria-label="Liens de pied de page">
                <Link to={PATHS.privacy} className="colony-footer__link">
                  Politiques de confidentialité
                </Link>
                <Link to={PATHS.contact} className="colony-footer__link">
                  Nous Contacter
                </Link>
              </nav>
            </div>
          </footer>
        )}
      </div>
    </div>
  );
}
