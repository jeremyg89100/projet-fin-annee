import type { AdminUser } from './admin';

export interface ApiUser {
  userId: number;
  nom: string;
  prenom: string;
  role: string;
}

export interface ApiUsersResponse {
  data: ApiUser[];
  page: number;
  limit: number;
  total: number;
  totalPage: number;
}

export interface UsersPage {
  users: AdminUser[];
  currentPage: number;
  totalPages: number;
  total: number;
}
