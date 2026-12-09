
import { type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { usePageTransition } from '../../hooks/usePageTransition';
import { PATHS } from '../../routes/paths';
import logo from '../../assets/logo.svg';
import '../../styles/components/header.css';

interface AuthMenuItem {
  label: string;
  to: string;
}

interface AuthLayoutProps {
  hero: ReactNode;
  children: ReactNode;
  logoTarget?: string;
  menuItems?: AuthMenuItem[];
  withFooter?: boolean;
}

export function AuthLayout({
  hero,
  children,
  logoTarget = PATHS.home,
  menuItems = [],
  withFooter = false,
}: AuthLayoutProps) {
  const navigateWithTransition = usePageTransition();

  return (
    <div className="colony-auth-page">
      <div className="colony-auth-shell">
        <header
          className="en-tete colony-header"
          style={{
            display: 'flex',
            flexDirection: 'row',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'nowrap',
            gap: '24px',
            width: '100%',
          }}
        >
          <div
            className="colony-header__brand"
            style={{
              display: 'flex',
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'flex-start',
              gap: '14px',
              flexShrink: 0,
            }}
          >
            <a
              href={logoTarget}
              className="logo"
              aria-label="Retour à l'accueil — SteamCity"
              onClick={(event) => {
                event.preventDefault();
                navigateWithTransition(logoTarget);
              }}
            >
              <img src={logo} alt="" className="logo__image" />
            </a>

            <div
              className="colony-brand-link__text"
              style={{
                display: 'flex',
                flexDirection: 'column',
                gap: '3px',
              }}
            >
              <span className="colony-brand-link__title">SteamCity</span>
              <span className="colony-brand-link__sub">Le dernier refuge</span>
            </div>
          </div>

          {menuItems.length > 0 && (
            <nav
              className="auth-navigation"
              aria-label="Navigation principale"
              style={{
                display: 'flex',
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'flex-end',
                flexWrap: 'nowrap',
                gap: '28px',
                marginLeft: 'auto',
                flexShrink: 0,
              }}
            >
              {menuItems.map((item) => (
                <a
                  key={item.to}
                  href={item.to}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    whiteSpace: 'nowrap',
                    padding: '8px 4px',
                    textDecoration: 'none',
                  }}
                  onClick={(event) => {
                    event.preventDefault();
                    navigateWithTransition(item.to);
                  }}
                >
                  {item.label}
                </a>
              ))}
            </nav>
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
                <span className="logo logo--small" aria-hidden="true">
                  <img src={logo} alt="" className="logo__image" />
                </span>

                <div>
                  <p className="colony-footer__name">SteamCity</p>
                  <p className="colony-footer__tagline">Le dernier refuge</p>
                </div>
              </div>

              <nav
                className="colony-footer__links"
                aria-label="Liens de pied de page"
              >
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
