import { useId, useState, type InputHTMLAttributes } from 'react';
import { Eye, EyeOff } from 'lucide-react';

interface AuthFieldProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'id' | 'className'> {
  label: string;
  error?: string;
  /** Ajoute le bouton œil pour afficher / masquer un mot de passe. */
  isPassword?: boolean;
}

/** Champ des formulaires d'authentification, avec message d'erreur relié pour les lecteurs d'écran. */
export function AuthField({ label, error, isPassword = false, type = 'text', ...inputProps }: AuthFieldProps) {
  const id = useId();
  const errorId = `${id}-error`;
  const [isVisible, setIsVisible] = useState(false);

  const input = (
    <input
      id={id}
      type={isPassword ? (isVisible ? 'text' : 'password') : type}
      className={`auth-field__input ${isPassword ? 'auth-field__input--with-toggle' : ''}`}
      aria-invalid={Boolean(error)}
      aria-describedby={error ? errorId : undefined}
      {...inputProps}
    />
  );

  return (
    <div className="auth-field">
      <label htmlFor={id} className="auth-field__label">
        {label}
      </label>

      {isPassword ? (
        <div className="auth-password-wrap">
          {input}
          <button
            type="button"
            className="auth-password-toggle"
            onClick={() => setIsVisible((visible) => !visible)}
            aria-label={isVisible ? 'Masquer le mot de passe' : 'Afficher le mot de passe'}
            aria-pressed={isVisible}
          >
            {isVisible ? <EyeOff size={20} aria-hidden="true" /> : <Eye size={20} aria-hidden="true" />}
          </button>
        </div>
      ) : (
        input
      )}

      {error && (
        <p id={errorId} className="auth-field__error">
          {error}
        </p>
      )}
    </div>
  );
}
