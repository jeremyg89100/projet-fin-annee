import { useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { GearIcon } from '../components/GearIcon';
import { RegisterForm } from '../components/RegisterForm';
import '../styles/FrontAuthTest.css';

interface RegisterPageProps {
  onNavigateToHome?: () => void;
  onNavigateToLogin?: () => void;
}

export function RegisterPage({ onNavigateToHome, onNavigateToLogin }: RegisterPageProps) {
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <div className="colony-auth-page">
      <div className="colony-auth-shell">
        <header className="colony-header">
          <a
            href="#accueil"
            className="colony-brand-link"
            aria-label="Retour à l'accueil — La Colonie"
            onClick={(event) => {
              if (onNavigateToHome) {
                event.preventDefault();
                onNavigateToHome();
              }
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

          <div className="colony-menu">
            <button
              type="button"
              className="colony-menu__trigger"
              aria-expanded={menuOpen}
              aria-haspopup="menu"
              aria-controls="colony-nav-dropdown"
              aria-label="Ouvrir le menu déroulant de navigation"
              onClick={() => setMenuOpen((prev) => !prev)}
            >
              <span>menu déroulant</span>
              <ChevronDown
                size={18}
                aria-hidden="true"
                className={`colony-menu__chevron ${menuOpen ? 'colony-menu__chevron--open' : ''}`}
              />
            </button>

            {menuOpen && (
              <nav
                id="colony-nav-dropdown"
                className="colony-menu__panel"
                aria-label="Navigation principale"
              >
                <a
                  href="#accueil"
                  className="colony-menu__item"
                  onClick={(event) => {
                    setMenuOpen(false);
                    if (onNavigateToHome) {
                      event.preventDefault();
                      onNavigateToHome();
                    }
                  }}
                >
                  Accueil
                </a>
                <a
                  href="#connexion"
                  className="colony-menu__item"
                  onClick={(event) => {
                    setMenuOpen(false);
                    if (onNavigateToLogin) {
                      event.preventDefault();
                      onNavigateToLogin();
                    }
                  }}
                >
                  Se connecter
                </a>
              </nav>
            )}
          </div>
        </header>

        <hr className="colony-divider" />

        <main className="colony-main">
          <div className="colony-hero">
            <div className="colony-hero__content">
              <p className="colony-hero__eyebrow">LE DERNIER REFUGE</p>

              <h1 className="colony-hero__title">
                Rejoindre
                <br />
                la colonie.
              </h1>

              <p className="colony-hero__subtitle">
                Inscris-toi au registre pour accéder à la boutique et suivre tes commandes.
              </p>
            </div>

            <div className="colony-hero__gears" aria-hidden="true">
              <GearIcon variant="main" className="colony-hero__gear colony-hero__gear--main" />
              <GearIcon variant="right" className="colony-hero__gear colony-hero__gear--small" />
            </div>
          </div>

          <div className="colony-form-column">
            <RegisterForm
              onSuccess={onNavigateToHome}
              onNavigateToLogin={onNavigateToLogin}
            />
          </div>
        </main>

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
              <a
                href="#politique-confidentialite"
                className="colony-footer__link"
                aria-label="Consulter les politiques de confidentialité"
              >
                Politiques de confidentialité
              </a>
              <a
                href="#contact"
                className="colony-footer__link"
                aria-label="Nous contacter via le bureau de poste"
              >
                Nous Contacter
              </a>
            </nav>
          </div>
        </footer>
      </div>
    </div>
  );
}
