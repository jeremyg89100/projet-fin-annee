import { useState, type ChangeEvent, type FormEvent } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import { submitLoginForm } from '../services/authService';
import { useNavigate } from 'react-router-dom';
import type { LoginFormPayload, LoginFormValues } from '../types/auth.types';

interface LoginFormProps {
  /** Appelé à la soumission pour naviguer vers l'accueil */
  onSuccess?: (payload: LoginFormPayload) => void;
  onNavigateToRegister?: () => void;
  onForgotPassword?: () => void;
}

type LoginFormErrors = Partial<Record<'email' | 'password', string>>;

const INITIAL_FORM: LoginFormValues = {
  email: '',
  password: '',
  rememberMe: false,
};

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function validateLogin(values: LoginFormValues): LoginFormErrors {
  const errors: LoginFormErrors = {};
  const email = values.email.trim();

  if (!email) errors.email = "L'adresse email est obligatoire.";
  else if (!EMAIL_REGEX.test(email)) errors.email = "Le format de l'adresse email n'est pas valide.";

  if (!values.password) errors.password = 'Le mot de passe est obligatoire.';

  return errors;
}

export function LoginForm({
  onSuccess,
  onNavigateToRegister,
  onForgotPassword,
}: LoginFormProps) {
  const navigate = useNavigate();
  const [formData, setFormData] = useState<LoginFormValues>(INITIAL_FORM);
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState<LoginFormErrors>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleChange = (event: ChangeEvent<HTMLInputElement>) => {
    const { name, value, type, checked } = event.target;
    const fieldName = name as keyof LoginFormValues;
    setFormData((prev) => ({
      ...prev,
      [fieldName]: type === 'checkbox' ? checked : value,
    }));
    setErrors((prev) => ({ ...prev, [fieldName]: undefined }));
    setServerError(null);
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isSubmitting) return;

    const validationErrors = validateLogin(formData);
    setErrors(validationErrors);
    if (Object.keys(validationErrors).length > 0) return;

    const payload: LoginFormPayload = {
      email: formData.email.trim().toLowerCase(),
      password: formData.password,
      rememberMe: formData.rememberMe,
    };

    setIsSubmitting(true);
    setServerError(null);

    try {
      const response = await submitLoginForm(payload);
      if (response.requiresTwoFactor) {
        const userId = response.user?.id;

        if (!userId) {
          throw new Error(
            "L'identifiant utilisateur est absent de la réponse du serveur."
          );
        }

        sessionStorage.setItem('pending2FAUserId', userId);
        sessionStorage.setItem('pending2FAEmail', payload.email);

        navigate('/verification-2fa', {
          state: {
            userId,
            email: payload.email,
          },
        });

        return;
      }

      onSuccess?.(payload);
    } catch (error) {
      setServerError(error instanceof Error ? error.message : 'Erreur réseau, réessaie plus tard.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="auth-stack">
      <section className="auth-card" aria-labelledby="login-card-title">
        <span className="auth-card__rivet auth-card__rivet--tl" aria-hidden="true" />
        <span className="auth-card__rivet auth-card__rivet--tr" aria-hidden="true" />
        <span className="auth-card__rivet auth-card__rivet--bl" aria-hidden="true" />
        <span className="auth-card__rivet auth-card__rivet--br" aria-hidden="true" />

        <div className="auth-card__header">
          <div className="auth-card__heading">
            <span className="auth-card__line" aria-hidden="true" />
            <h2 id="login-card-title" className="auth-card__title">
              Connexion
            </h2>
            <span className="auth-card__line" aria-hidden="true" />
          </div>
        </div>

        <form
          className="auth-form"
          onSubmit={handleSubmit}
          noValidate
          aria-label="Formulaire de connexion"
          aria-busy={isSubmitting}
        >
          <div className="auth-field">
            <label htmlFor="login-email" className="auth-field__label">
              ADRESSE EMAIL
            </label>
            <input
              id="login-email"
              name="email"
              type="email"
              autoComplete="email"
              inputMode="email"
              placeholder="••••••••"
              maxLength={320}
              value={formData.email}
              onChange={handleChange}
              aria-label="Adresse email"
              aria-invalid={Boolean(errors.email)}
              aria-describedby={errors.email ? 'login-email-error' : undefined}
              className="auth-field__input"
            />
            {errors.email && (
              <p id="login-email-error" className="auth-field__error">
                {errors.email}
              </p>
            )}
          </div>

          <div className="auth-field">
            <label htmlFor="login-password" className="auth-field__label">
              MOT DE PASSE
            </label>
            <div className="auth-password-wrap">
              <input
                id="login-password"
                name="password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                placeholder="••••••••"
                value={formData.password}
                onChange={handleChange}
                aria-label="Mot de passe"
                aria-invalid={Boolean(errors.password)}
                aria-describedby={errors.password ? 'login-password-error' : undefined}
                className="auth-field__input auth-field__input--with-toggle"
              />
              <button
                type="button"
                className="auth-password-toggle"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Masquer le mot de passe' : 'Afficher le mot de passe'}
                aria-pressed={showPassword}
              >
                {showPassword ? (
                  <EyeOff size={20} aria-hidden="true" />
                ) : (
                  <Eye size={20} aria-hidden="true" />
                )}
              </button>
            </div>
            {errors.password && (
              <p id="login-password-error" className="auth-field__error">
                {errors.password}
              </p>
            )}
          </div>

          <div className="auth-options-row">
            <label htmlFor="login-rememberMe" className="auth-checkbox auth-checkbox--compact">
              <input
                id="login-rememberMe"
                name="rememberMe"
                type="checkbox"
                checked={formData.rememberMe}
                onChange={handleChange}
                aria-label="Se souvenir de moi"
                className="auth-checkbox__input"
              />
              <span className="auth-checkbox__text">Se souvenir de moi</span>
            </label>

            <a
              href="#mot-de-passe-oublie"
              className="auth-forgot-link"
              aria-label="Réinitialiser mon mot de passe oublié"
              onClick={(event) => {
                if (onForgotPassword) {
                  event.preventDefault();
                  onForgotPassword();
                }
              }}
            >
              Mot de passe oublié ?
            </a>
          </div>

          {serverError && (
            <p className="auth-server-error" role="alert">
              {serverError}
            </p>
          )}

          <button
            type="submit"
            className="auth-submit"
            aria-label="Se connecter à la colonie"
            disabled={isSubmitting}
          >
            {isSubmitting ? 'Connexion en cours…' : 'Se connecter'}
          </button>
        </form>
      </section>

      <aside className="auth-switch-box" aria-label="Création de compte">
        <p className="auth-switch-box__text">Vous n&apos;avez pas encore de compte ?</p>
        <button
          type="button"
          className="auth-secondary-btn"
          aria-label="Aller à la page Créer un compte"
          onClick={onNavigateToRegister}
        >
          Créer un compte
        </button>
      </aside>
    </div>
  );
}