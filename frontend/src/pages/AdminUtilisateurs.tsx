
import { useState } from 'react'
import Pagination from '../components/Pagination.tsx'
import '../styles/admin-utilisateurs.css'

const utilisateurs = [25, 26, 80, 78]

export default function AdminUtilisateurs() {
  const [pageActuelle, setPageActuelle] = useState(1)

  return (
    <main className="contenu-page">
      <div className="entete-page">
        <h1 className="titre-page">Utilisateurs</h1>
      </div>

      <div className="contenu">
        <section className="cadre-pointille admin-users">
          <ul className="admin-users__liste">
            {utilisateurs.map((id) => (
              <li key={id} className="carte admin-users__carte">
                <p className="admin-users__id">Utilisateur {id}</p>

                <label className="sr-only" htmlFor={`role-${id}`}>
                  Rôle de l'utilisateur {id}
                </label>

                <select
                  id={`role-${id}`}
                  className="admin-users__role"
                  defaultValue=""
                >
                  <option value="" disabled>Rôle</option>
                  <option value="membre">Membre</option>
                  <option value="moderateur">Modérateur</option>
                  <option value="admin">Admin</option>
                </select>

                <p className="admin-users__nom">Nom prénom</p>

                <label className="admin-users__bannir">
                  Bannir
                  <input type="checkbox" />
                </label>
              </li>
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
