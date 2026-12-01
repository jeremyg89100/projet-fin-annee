import { useState } from 'react';
import { ChevronDown } from 'lucide-react';
import manometreSvg from '../assets/manometre.svg';
import { GearIcon } from '../components/GearIcon';
import { LoginForm } from '../components/LoginForm';
import '../styles/FrontAuthTest.css';

interface LoginPageProps {
  onNavigateToHome?: () => void;
  onNavigateToRegister?: () => void;
  onForgotPassword?: () => void;
}

export function LoginPage({
  onNavigateToHome,
  onNavigateToRegister,
  onForgotPassword,
}: LoginPageProps) {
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
              aria-controls="colony-login-nav-dropdown"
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
                id="colony-login-nav-dropdown"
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
                  href="#inscription"
                  className="colony-menu__item"
                  onClick={(event) => {
                    setMenuOpen(false);
                    if (onNavigateToRegister) {
                      event.preventDefault();
                      onNavigateToRegister();
                    }
                  }}
                >
                  Créer un compte
                </a>
              </nav>
            )}
          </div>
        </header>

        <hr className="colony-divider" />

        <main className="colony-main">
          <div className="colony-hero colony-hero--login">
            <div className="colony-hero__content">
              <p className="colony-hero__eyebrow">LE DERNIER REFUGE</p>

              <h1 className="colony-hero__title">
                Bon retour,
                <br />
                survivant.
              </h1>

              <p className="colony-hero__subtitle">
                Identifie-toi pour franchir les portes de la colonie.
              </p>
            </div>

            <div className="colony-manometer" aria-hidden="true">
              <GearIcon variant="left" className="colony-manometer__gear-left" />
              <div className="colony-manometer__dial">
                <img
                  src={manometreSvg}
                  alt=""
                  draggable={false}
                  className="colony-manometer__img"
                />
                <span className="colony-manometer__label">ACCÈS</span>
              </div>
              <GearIcon variant="right" className="colony-manometer__gear-right" />
            </div>
          </div>

          <div className="colony-form-column">
            <LoginForm
              onSuccess={onNavigateToHome}
              onNavigateToRegister={onNavigateToRegister}
              onForgotPassword={onForgotPassword}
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
