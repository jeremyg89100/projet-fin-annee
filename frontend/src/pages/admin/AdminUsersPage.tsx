import { useState } from 'react';
import { PageHeader } from '../../components/ui/PageHeader';
import { Pagination } from '../../components/ui/Pagination';
import '../../styles/pages/admin-users.css';

// Données de démonstration en attendant les routes admin du backend.
const DEMO_USER_IDS = [25, 26, 80, 78];
const DEMO_TOTAL_PAGES = 4;

const ROLE_OPTIONS = [
  { value: 'membre', label: 'Membre' },
  { value: 'moderateur', label: 'Modérateur' },
  { value: 'admin', label: 'Admin' },
];

export function AdminUsersPage() {
  const [currentPage, setCurrentPage] = useState(1);

  return (
    <main className="contenu-page">
      <PageHeader title="Utilisateurs" />

      <div className="contenu">
        <section className="cadre-pointille admin-users">
          <ul className="admin-users__liste">
            {DEMO_USER_IDS.map((id) => (
              <li key={id} className="carte admin-users__carte">
                <p className="admin-users__id">Utilisateur {id}</p>

                <label className="sr-only" htmlFor={`user-role-${id}`}>
                  Rôle de l'utilisateur {id}
                </label>
                <select id={`user-role-${id}`} className="admin-users__role" defaultValue="">
                  <option value="" disabled>
                    Rôle
                  </option>
                  {ROLE_OPTIONS.map((role) => (
                    <option key={role.value} value={role.value}>
                      {role.label}
                    </option>
                  ))}
                </select>

                <p className="admin-users__nom">Nom prénom</p>

                <label className="admin-users__bannir">
                  Bannir
                  <input type="checkbox" />
                </label>
              </li>
            ))}
          </ul>

          <Pagination currentPage={currentPage} totalPages={DEMO_TOTAL_PAGES} onPageChange={setCurrentPage} />
        </section>
      </div>
    </main>
  );
}
