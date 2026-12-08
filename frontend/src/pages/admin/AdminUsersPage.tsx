import { useEffect, useState } from 'react';
import { PageHeader } from '../../components/ui/PageHeader';
import { Pagination } from '../../components/ui/Pagination';
import { fetchUsers, updateUserRole } from '../../api/userApi';
import { fetchUsers, toggleUserBan } from '../../api/userApi';
import type { AdminUser } from '../../types/admin';
import type { UserRole } from '../../types/auth';
import '../../styles/pages/admin-users.css';

const ROLE_OPTIONS: { value: UserRole; label: string }[] = [
  { value: 'USER', label: 'Utilisateur' },
  { value: 'EDITOR', label: 'Éditeur' },
  { value: 'ADMIN', label: 'Admin' },
];

export function AdminUsersPage() {
  const [currentPage, setCurrentPage] = useState(1);
  const [reloadTick, setReloadTick] = useState(0);
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [totalPages, setTotalPages] = useState(1);
  const [isLoading, setIsLoading] = useState(true);
  const [togglingUserId, setTogglingUserId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [updatingUserId, setUpdatingUserId] = useState<AdminUser['id'] | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  useEffect(() => {
    let isCancelled = false;

    async function loadUsers() {
      setIsLoading(true);
      setError(null);

      try {
        const result = await fetchUsers(currentPage);
        if (isCancelled) return;
        setUsers(result.users);
        setTotalPages(result.totalPages);
      } catch (err) {
        if (isCancelled) return;
        setError(err instanceof Error ? err.message : 'Erreur lors du chargement des utilisateurs.');
      } finally {
        if (!isCancelled) {
          setIsLoading(false);
        }
      }
    }

    loadUsers();

    return () => {
      isCancelled = true;
    };
  }, [currentPage, reloadTick]);

  async function handleToggleBan(userId: string) {
    if (togglingUserId) return;

    setError(null);
    setTogglingUserId(userId);

    try {
      await toggleUserBan(userId);
      setReloadTick((previousTick) => previousTick + 1);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Impossible de mettre à jour le statut de bannissement.',
      );
    } finally {
      setTogglingUserId(null);
    }
  }

  async function handleRoleChange(
    userId: AdminUser['id'],
    newRole: UserRole
  ) {
    setSuccessMessage(null);
    const user = users.find((item) => item.id === userId);

    if (!user || user.role === newRole || updatingUserId !== null) {
      return;
    }

    setUpdatingUserId(userId);
    setError(null);

    try {
      await updateUserRole(userId, newRole);

      setUsers((previousUsers) =>
        previousUsers.map((item) =>
          item.id === userId
            ? { ...item, role: newRole }
            : item
        )
        
      );

      setSuccessMessage(
        `Le rôle de ${user.fullName} a été modifié avec succès.`
      );

    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Erreur lors de la modification du rôle.'
      );
    } finally {
      setUpdatingUserId(null);
    }
  }

  return (
    <main className="contenu-page">
      <PageHeader title="Utilisateurs" />

      <div className="contenu">
        <section className="cadre-pointille admin-users">
          {isLoading && <p className="admin-users__etat">Chargement des utilisateurs...</p>}

          {!isLoading && error && (
            <p className="admin-users__erreur" role="alert">
              {error}
            </p>
          )}

          {!isLoading && !error && users.length === 0 && (
            <p className="admin-users__vide">Aucun utilisateur trouvé.</p>
          )}

          {successMessage && (
            <p className="admin-users__etat" role="status">
              {successMessage}
            </p>
          )}

          {!isLoading && !error && users.length > 0 && (
            <ul className="admin-users__liste">
              {users.map((user) => (
                <li key={user.id} className="carte admin-users__carte">
                  <p className="admin-users__id">Utilisateur {user.id}</p>

                  <label className="sr-only" htmlFor={`user-role-${user.id}`}>
                    Rôle de l'utilisateur {user.id}
                  </label>
                  <select
                    id={`user-role-${user.id}`}
                    className="admin-users__role"
                    value={user.role}
                    disabled={updatingUserId !== null}
                    onChange={(event) =>
                      handleRoleChange(
                        user.id,
                        event.target.value as UserRole
                      )
                    }
                  >
                    {ROLE_OPTIONS.map((role) => (
                      <option key={role.value} value={role.value}>
                        {role.label}
                      </option>
                    ))}
                  </select>

                  {updatingUserId === user.id && (
                    <span className="admin-users__etat">
                      Enregistrement...
                    </span>
                  )}
                  <p className="admin-users__nom">{user.fullName}</p>

                  <label className="admin-users__bannir">
                    Bannir
                    <input
                      type="checkbox"
                      checked={Boolean(user.isBanned)}
                      disabled={togglingUserId === user.id}
                      onChange={() => handleToggleBan(user.id)}
                    />
                  </label>
                </li>
              ))}
            </ul>
          )}

          <Pagination currentPage={currentPage} totalPages={totalPages} onPageChange={setCurrentPage} />
        </section>
      </div>
    </main>
  );
}