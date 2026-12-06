import { useState } from 'react';
import { toggleTwoFactor } from '../../api/accountApi';
import { useCodePrompt } from '../../hooks/useCodePrompt';
import { useUnauthorizedRedirect } from '../../hooks/useUnauthorizedRedirect';
import { getErrorMessage } from '../../utils/errors';

interface TwoFactorToggleProps {
  isEnabled: boolean;
  onChange: (isEnabled: boolean) => void;
}

/** Interrupteur A2F : demande le code à 6 chiffres avant d'envoyer le changement. */
export function TwoFactorToggle({ isEnabled, onChange }: TwoFactorToggleProps) {
  const { askCode, codeModal } = useCodePrompt();
  const redirectIfUnauthorized = useUnauthorizedRedirect();
  const [isSaving, setIsSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleToggle = async () => {
    if (isSaving) return;

    const code = await askCode("Saisis le code à 6 chiffres reçu par mail pour modifier l'A2F.");
    if (!code) return;

    setIsSaving(true);
    setMessage(null);
    setError(null);
    try {
      const nowEnabled = await toggleTwoFactor(code);
      onChange(nowEnabled);
      setMessage(nowEnabled ? "L'A2F est activée." : "L'A2F est désactivée.");
    } catch (toggleError) {
      if (!redirectIfUnauthorized(toggleError)) setError(getErrorMessage(toggleError));
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="compte__a2f">
      <hr className="separateur" />
      <div className="compte__a2f-ligne">
        <span id="two-factor-label" className="compte__a2f-label">
          Authentification à deux facteurs
        </span>
        <button
          type="button"
          role="switch"
          className="interrupteur"
          aria-checked={isEnabled}
          aria-labelledby="two-factor-label"
          onClick={handleToggle}
          disabled={isSaving}
        >
          <span className="interrupteur__curseur" aria-hidden="true" />
        </button>
      </div>

      {error && (
        <p className="compte__erreur compte__erreur--serveur" role="alert">
          {error}
        </p>
      )}
      {message && (
        <p className="compte__succes" role="status">
          {message}
        </p>
      )}

      {codeModal}
    </div>
  );
}
