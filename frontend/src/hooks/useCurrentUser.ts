import { useMemo } from 'react';
import { getToken } from '../api/tokenStorage';
import type { UserRole } from '../types/auth';
import { decodeJwtPayload } from '../utils/jwt';

export interface SessionUser {
  id: string;
  role: UserRole;
}

function readRole(value: unknown): UserRole {
  const role = String(value ?? 'USER').toUpperCase();
  return role === 'ADMIN' || role === 'EDITOR' ? role : 'USER';
}

/**
 * Utilisateur connecté, lu depuis le token stocké.
 * Sert uniquement à adapter l'affichage : le backend reste seul juge des droits.
 */
export function useCurrentUser() {
  const token = getToken();

  const user = useMemo<SessionUser | null>(() => {
    const payload = token ? decodeJwtPayload(token) : null;
    if (!payload) return null;
    return {
      id: String(payload.userId ?? payload.sub ?? payload.id ?? ''),
      role: readRole(payload.role),
    };
  }, [token]);

  return {
    user,
    isLoggedIn: user !== null,
    hasRole: (roles: UserRole[]) => user !== null && roles.includes(user.role),
  };
}
