import { Fragment, useState } from 'react'
import Pagination from '../components/Pagination.tsx'
import { Link } from 'react-router-dom'
import '../styles/admin-commandes.css'

const commandes = [8, 10, 13]

export default function AdminCommandes() {
  const [pageActuelle, setPageActuelle] = useState(1)
  return (
    <main className="contenu-page">
      <div className="entete-page">
        <h1 className="titre-page">Commandes</h1>
      </div>

      <div className="contenu">
        <section className="cadre-pointille admin-commandes">
          <ul className="admin-commandes__liste">
            {commandes.map((id, i) => (
              <Fragment key={id}>
                {i > 0 && <li aria-hidden="true" className="admin-commandes__sep"><hr className="separateur separateur--rouille" /></li>}
                <li className="carte admin-commandes__carte">
                  <div className="admin-commandes__haut">
                    <p className="admin-commandes__client">Utilisateur {id}</p>
                    <span className="admin-commandes__prix">Prix $$</span>
                  </div>
                  <Link
                    to={`/commande/${id}`}
                    className="admin-commandes__voir">
                    Voir la commande
                  </Link>
                </li>
              </Fragment>
            ))}
          </ul>
          <Pagination
            total={4}
            pageActuelle={pageActuelle}
            onChange={setPageActuelle}
          />
        </section>
      </div>
    </main>
  )
}
