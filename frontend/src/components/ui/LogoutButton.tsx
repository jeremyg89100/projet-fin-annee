import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { logout } from '../../api/authApi';
import { isApiError } from '../../api/client';
import { clearToken } from '../../api/tokenStorage';
import { PATHS } from '../../routes/paths';
import { getErrorMessage } from '../../utils/errors';
import '../../styles/components/logout-button.css';

interface LogoutButtonProps {
  className?: string;
  onLoggedOut?: () => void;
}

export function LogoutButton({ className = 'bouton bouton--contour', onLoggedOut }: LogoutButtonProps) {
  const navigate = useNavigate();
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleLogout = async () => {
    if (isLoggingOut) return;
    setIsLoggingOut(true);
    setError(null);

    try {
      await logout();
    } catch (logoutError) {
      // Une session déjà expirée (401) compte comme une déconnexion réussie.
      if (!isApiError(logoutError, 401)) {
        setError(getErrorMessage(logoutError));
        setIsLoggingOut(false);
        return;
      }
    }

    clearToken();
    onLoggedOut?.();
    navigate(PATHS.login, { replace: true });
  };

  return (
    <>
      <button type="button" className={className} onClick={handleLogout} disabled={isLoggingOut} aria-busy={isLoggingOut}>
        {isLoggingOut ? 'Déconnexion…' : 'Se déconnecter'}
      </button>
      {error && (
        <p className="deconnexion__erreur" role="alert">
          {error}
        </p>
      )}
    </>
  );
}
