import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { getCurrentUser } from '../../api/authApi';
import { isApiError } from '../../api/client';
import { getToken } from '../../api/tokenStorage';
import { useAsyncData } from '../../hooks/useAsyncData';
import { PATHS } from '../../routes/paths';
import type { UserRole } from '../../types/auth';

interface RequireRoleProps {
  /** Rôles autorisés à voir les pages protégées. */
  roles: UserRole[];
}

/** Vérifie le rôle auprès du backend (GET /auth/me) : le token seul pourrait être modifié dans le navigateur. */
async function loadRole(): Promise<UserRole | 'logged-out'> {
  try {
    const user = await getCurrentUser();
    return user.role;
  } catch (error) {
    if (isApiError(error, 401)) return 'logged-out';
    throw error;
  }
}

/**
 * Protège un groupe de routes : à placer comme route parente.
 * - pas connecté (ou session expirée) → page de connexion, puis retour sur la page demandée ;
 * - connecté sans le bon rôle → accueil.
 */
export function RequireRole({ roles }: RequireRoleProps) {
  const location = useLocation();
  const hasToken = getToken() !== null;
  const { data: role, error, isLoading } = useAsyncData(() => (hasToken ? loadRole() : Promise.resolve('logged-out' as const)), [
    hasToken,
  ]);

  if (!hasToken || role === 'logged-out') {
    return <Navigate to={PATHS.login} replace state={{ from: location.pathname }} />;
  }

  if (isLoading) {
    return (
      <main className="contenu-page">
        <p className="contenu" role="status">
          Vérification de tes droits d'accès…
        </p>
      </main>
    );
  }

  if (error || !role) {
    return (
      <main className="contenu-page">
        <p className="contenu" role="alert">
          {error ?? 'Impossible de vérifier tes droits pour le moment.'}
        </p>
      </main>
    );
  }

  if (!roles.includes(role)) {
    return <Navigate to={PATHS.home} replace />;
  }

  return <Outlet />;
}
