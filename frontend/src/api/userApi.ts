import { apiRequest } from './client';
import type { AdminUser, ToggleUserBanResponse } from '../types/admin';
import type { UserRole } from '../types/auth';
import type { ApiUser, ApiUsersResponse, UsersPage } from '../types/users';

const ROLES: UserRole[] = ['ADMIN', 'EDITOR', 'USER'];

export async function toggleUserBan(userId: string): Promise<ToggleUserBanResponse> {
  return apiRequest<ToggleUserBanResponse>(`/admin/userBan/${encodeURIComponent(userId)}`, {
    method: 'PATCH',
    errorMessages: {
      400: 'Identifiant utilisateur invalide',
      401: 'Session expirée. Veuillez vous reconnecter',
      403: 'Accès refusé : droits administrateur requis',
      404: 'Utilisateur introuvable',
      500: 'Erreur interne lors de la mise à jour du bannissement',
    },
  });
}

function parseRole(role: string): UserRole {
  return ROLES.includes(role as UserRole) ? (role as UserRole) : 'USER';
}

function toAdminUser(user: ApiUser): AdminUser {
  const firstName = user.prenom.trim();
  const lastName = user.nom.trim();

  return {
    id: String(user.userId),
    firstName,
    lastName,
    fullName: `${firstName} ${lastName}`.trim() || 'Utilisateur',
    email: '',
    role: parseRole(user.role),
    isEmailVerified: false,
    isBanned: Boolean(user.isBanned),
  };
}

function toUsersPage(res: ApiUsersResponse): UsersPage {
  return {
    users: res.data.map(toAdminUser),
    currentPage: res.page,
    totalPages: Math.max(1, res.totalPage),
    total: res.total,
  };
}

export async function fetchUsers(page = 1): Promise<UsersPage> {
  const safePage = Math.max(1, Math.floor(page) || 1);
  const query = new URLSearchParams({ page: String(safePage) });

  const res = await apiRequest<ApiUsersResponse>(`/admin/users?${query}`, {
    errorMessages: {
      401: 'Session expirée. Veuillez vous reconnecter.',
      403: 'Accès refusé : droits administrateur requis.',
      500: 'Erreur interne lors de la récupération des utilisateurs.',
    },
  });

  return toUsersPage(res);
<<<<<<< HEAD
}

export async function updateUserRole(
  userId: AdminUser['id'],
  role: UserRole
): Promise<void> {
  await apiRequest<void>(`/admin/userRole/${encodeURIComponent(userId)}`, {
    method: 'PATCH',
    body: { role },
    errorMessages: {
      401: 'Session expirée. Veuillez vous reconnecter.',
      403: 'Accès refusé : droits administrateur requis.',
      404: 'Utilisateur introuvable.',
      500: 'Erreur interne lors de la modification du rôle.',
    },
  });
}

=======
}
>>>>>>> 664c0f2be94ca8f187574eb55de1b65c5082c15c
