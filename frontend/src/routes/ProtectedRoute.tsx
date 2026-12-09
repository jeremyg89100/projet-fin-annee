import { Navigate, Outlet } from "react-router-dom";
import { useCurrentUser } from "../hooks/useCurrentUser";
import type { UserRole } from "../types/auth";
import { PATHS } from "./paths";

interface ProtectedrouteProps {
  allowedRoles?: UserRole[];
}

export function ProtectedRoute({ allowedRoles }: ProtectedrouteProps) {
  const { user, isLoggedIn, hasRole } = useCurrentUser();

  if (!isLoggedIn) {
    return <Navigate to={PATHS.login} replace />;
  }

  if (allowedRoles && !hasRole(allowedRoles)) {
    const fallback = user?.role === "EDITOR" ? PATHS.editor : PATHS.home;
    return <Navigate to={fallback} replace />;
  }

  return <Outlet />;
}
