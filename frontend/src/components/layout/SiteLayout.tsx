import { Outlet } from 'react-router-dom';
import { Footer } from './Footer';
import { Header } from './Header';
import { ToxicityGauge } from './ToxicityGauge';

/** Mise en page des pages du site : jauge de toxicité, en-tête, contenu de la route, pied de page. */
export function SiteLayout() {
  return (
    <div className="page page--avec-jauge">
      <ToxicityGauge />
      <div className="page__colonne">
        <Header />
        <Outlet />
        <Footer />
      </div>
    </div>
  );
}
