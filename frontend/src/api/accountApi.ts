import { apiRequest } from "./client";
import type { AccountProfile } from "../types/account";

interface UserResponse {
  firstName?: string;
  lastName?: string;
  email?: string;
  isEmailVerified?: boolean;
  is2FA?: boolean;
}

export async function getAccountProfile(): Promise<AccountProfile> {
  const user = await apiRequest<UserResponse>("/users/me");
  return {
    firstName: user.firstName ?? "",
    lastName: user.lastName ?? "",
    email: user.email ?? "",
    isEmailVerified: user.isEmailVerified !== false,
    isTwoFactorEnabled: Boolean(user.is2FA),
  };
}

export function updateEmail(email: string): Promise<unknown> {
  return apiRequest("/users/me", { method: "PATCH", body: { email } });
}

export function updatePassword(
  oldPassword: string,
  newPassword: string,
): Promise<unknown> {
  return apiRequest("/users/me/password", {
    method: "PATCH",
    body: { oldPassword, newPassword },
  });
}

/** Active ou désactive l'A2F et renvoie le nouvel état. */
export async function toggleTwoFactor(confirmation: string): Promise<boolean> {
  const { is2FA } = await apiRequest<{ is2FA: boolean }>("/users/me/2fa", {
    method: "PATCH",
    body: { password: confirmation },
  });
  return is2FA;
}

export function deleteAccount(password: string): Promise<unknown> {
  return apiRequest("/users/me", {
    method: "DELETE",
    body: { password },
  });
}
