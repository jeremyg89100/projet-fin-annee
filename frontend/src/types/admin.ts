import type { UserRole } from './auth';

export interface AdminUser {
  id: string;
  firstName: string;
  lastName: string;
  fullName: string;
  email: string;
  role: UserRole;
  isEmailVerified: boolean;
  isBanned: boolean;
}

export interface AdminOrder {
  id: string;
  orderNumber: string;
  clientLabel: string;
  price: number;
}

export interface AdminOrdersResponse {
  orders: AdminOrder[];
  currentPage: number;
  totalPages: number;
  total: number;
}

export interface ApiAdminOrder {
  orderId: string;
  order: string;
  client?: string;
  prix: number | string;
}

export interface ApiAdminOrdersResponse {
  data: ApiAdminOrder[];
  page: number;
  limit: number;
  total: number;
  totalPage: number;
}

export interface ToggleUserBanResponse {
  id: string;
  isBanned: boolean;
}