import { useNavigate } from 'react-router-dom';
import { isApiError } from '../api/client';
import { PATHS } from '../routes/paths';

/**
 * Renvoie une fonction à appeler dans un `catch` : si la session a expiré (401),
 * elle redirige vers la connexion et renvoie `true`.
 */
export function useUnauthorizedRedirect() {
  const navigate = useNavigate();

  return (error: unknown): boolean => {
    if (!isApiError(error, 401)) return false;
    navigate(PATHS.login, { replace: true });
    return true;
  };
}
