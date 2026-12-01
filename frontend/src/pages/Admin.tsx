import { Link } from 'react-router-dom'
import rouage from '../assets/rouage.svg'
import '../styles/admin.css'

const utilisateurs = [1, 93]
const produits = [{ id: 1, nom: 'Nom' }, { id: 2, nom: 'Nom' }]
const commandes = [93, 94]

export default function Admin() {
  return (
    <main className="contenu-page">
      <div className="entete-page">
        <img className="rouage-deco" src={rouage} width={160} height={160} alt="" />
        <p className="surtitre">Le dernier refuge</p>
        <h1 className="titre-page">Administrateur</h1>
      </div>

      <div className="contenu admin">
        <section className="panneau admin__bloc" aria-labelledby="t-users">
          <h2 id="t-users" className="admin__titre">Nouveaux utilisateurs</h2>
          <ul className="admin__liste">
            {utilisateurs.map((id) => (
              <li key={id}>
                <Link to="/admin/utilisateurs" className="admin__etiquette admin__etiquette--bordee">
                  Utilisateur #{id}
                </Link>
              </li>
            ))}
          </ul>
          <Link to="/admin/utilisateurs" className="admin__lien">Voir la liste des utilisateurs</Link>
        </section>

        <section className="panneau panneau--clair admin__bloc admin__bloc--clair" aria-labelledby="t-produits">
          <h2 id="t-produits" className="admin__titre">Nouveaux Produits</h2>
          <ul className="admin__liste">
            {produits.map((p) => (
              <li key={p.id}>
                <Link to="/produit" className="admin__mini-produit">
                  <span className="admin__mini-image" />
                  {p.nom}
                </Link>
              </li>
            ))}
          </ul>
          <div className="admin__liens">
            <Link to="/produits" className="admin__lien">Voir la liste des produits</Link>
            <Link to="/admin/produits/ajouter" className="admin__lien">+ Ajouter un produit</Link>
          </div>
        </section>

        <section className="panneau admin__bloc" aria-labelledby="t-commandes">
          <h2 id="t-commandes" className="admin__titre">Nouvelles commandes</h2>
          <ul className="admin__liste">
            {commandes.map((id) => (
              <li key={id}>
                <Link to="/admin/commandes" className="admin__etiquette">Commande #{id}</Link>
              </li>
            ))}
          </ul>
          <Link to="/admin/commandes" className="admin__lien">Voir la liste des commandes disponibles</Link>
        </section>
      </div>
    </main>
  )
}
