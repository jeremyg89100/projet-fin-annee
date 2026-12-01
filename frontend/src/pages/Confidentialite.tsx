import '../styles/confidentialite.css'

const sections = [
  'Données collectées',
  'Utilisation des données',
  'Durée de conservation',
  'Cookies',
  'Tes droits',
  'Contact',
]

export default function Confidentialite() {
  return (
    <main className="contenu-page">
      <div className="entete-page">
        <p className="surtitre">Le dernier refuge</p>
        <h1 className="titre-page">Politique de confidentialité</h1>
        <p className="sous-titre">Dernière mise à jour : [DATE À COMPLÉTER]</p>
      </div>

      <div className="contenu confidentialite">
        <article className="carte rivete confidentialite__texte">
          <span className="rivets" aria-hidden="true" />
          {sections.map((titre, i) => (
            <section key={titre} className="confidentialite__section">
              <h2>{i + 1}. {titre}</h2>
              <p>[TEXTE À COMPLÉTER]</p>
            </section>
          ))}
        </article>
      </div>
    </main>
  )
}
