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
