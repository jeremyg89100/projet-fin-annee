import { PageHeader } from '../components/ui/PageHeader';
import '../styles/pages/privacy.css';

const SECTION_TITLES = [
  'Données collectées',
  'Utilisation des données',
  'Durée de conservation',
  'Cookies',
  'Tes droits',
  'Contact',
];

export function PrivacyPage() {
  return (
    <main className="contenu-page">
      <PageHeader
        eyebrow="Le dernier refuge"
        title="Politique de confidentialité"
        subtitle="Dernière mise à jour : [DATE À COMPLÉTER]"
      />

      <div className="contenu confidentialite">
        <article className="carte rivete confidentialite__texte">
          <span className="rivets" aria-hidden="true" />
          {SECTION_TITLES.map((title, index) => (
            <section key={title} className="confidentialite__section">
              <h2>
                {index + 1}. {title}
              </h2>
              <p>[TEXTE À COMPLÉTER]</p>
            </section>
          ))}
        </article>
      </div>
    </main>
  );
}
