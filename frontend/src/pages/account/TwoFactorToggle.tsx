import { useState } from 'react';
import { useCurrentUser } from '../../hooks/useCurrentUser';
import { TwoFactorModal } from './TwoFactorModal';

interface TwoFactorToggleProps {
  isEnabled: boolean;
  onChange: (isEnabled: boolean) => void;
}

/** Interrupteur A2F : ouvre la fenêtre mot de passe → code reçu par mail. */
export function TwoFactorToggle({ isEnabled, onChange }: TwoFactorToggleProps) {
  const { user } = useCurrentUser();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const handleToggled = (nowEnabled: boolean) => {
    onChange(nowEnabled);
    setMessage(nowEnabled ? "L'A2F est activée." : "L'A2F est désactivée.");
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
          onClick={() => {
            setMessage(null);
            setIsModalOpen(true);
          }}
          disabled={!user || isModalOpen}
        >
          <span className="interrupteur__curseur" aria-hidden="true" />
        </button>
      </div>

      {message && (
        <p className="compte__succes" role="status">
          {message}
        </p>
      )}

      {isModalOpen && user && (
        <TwoFactorModal
          userId={user.id}
          isEnabled={isEnabled}
          onClose={() => setIsModalOpen(false)}
          onToggled={handleToggled}
        />
      )}
    </div>
  );
}
