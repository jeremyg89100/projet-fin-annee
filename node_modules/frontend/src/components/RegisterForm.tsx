import { useState, type ChangeEvent, type FormEvent } from 'react';
import { Eye, EyeOff } from 'lucide-react';
// TODO BACKEND : réactiver l'import quand l'endpoint POST /registerForm est prêt
// import { submitRegisterForm } from '../services/authService';
import type { RegisterFormPayload, RegisterFormValues } from '../types/auth.types';

interface RegisterFormProps {
  /** Appelé à la soumission pour naviguer vers l'accueil */
  onSuccess?: (payload: RegisterFormPayload) => void;
  onNavigateToLogin?: () => void;
}

const INITIAL_FORM: RegisterFormValues = {
  lastName: '',
  firstName: '',
  email: '',
  password: '',
  confirmPassword: '',
  acceptPolicy: false,
};

export function RegisterForm({ onSuccess, onNavigateToLogin }: RegisterFormProps) {
  const [formData, setFormData] = useState<RegisterFormValues>(INITIAL_FORM);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  // Met à jour un champ texte ou la checkbox selon le type d'input
  const handleChange = (event: ChangeEvent<HTMLInputElement>) => {
    const { name, value, type, checked } = event.target;
    const fieldName = name as keyof RegisterFormValues;
    setFormData((prev) => ({
      ...prev,
      [fieldName]: type === 'checkbox' ? checked : value,
    }));
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const payload: RegisterFormPayload = {
      lastName: formData.lastName.trim(),
      firstName: formData.firstName.trim(),
      email: formData.email.trim().toLowerCase(),
      password: formData.password,
    };

    // TODO BACKEND : réactiver la validation stricte + l'appel POST /registerForm
    // if (!payload.lastName || !payload.firstName || !payload.email) return;
    // if (formData.password.length < 8 || formData.password !== formData.confirmPassword) return;
    // if (!formData.acceptPolicy) return;
    // await submitRegisterForm(payload);

    // Navigation front directe en attendant le back-end
    onSuccess?.(payload);
  };

  return (
    <section className="auth-card" aria-labelledby="register-card-title">
      <span className="auth-card__rivet auth-card__rivet--tl" aria-hidden="true" />
      <span className="auth-card__rivet auth-card__rivet--tr" aria-hidden="true" />
      <span className="auth-card__rivet auth-card__rivet--bl" aria-hidden="true" />
      <span className="auth-card__rivet auth-card__rivet--br" aria-hidden="true" />

      <div className="auth-card__header">
        <div className="auth-card__heading">
          <span className="auth-card__line" aria-hidden="true" />
          <h2 id="register-card-title" className="auth-card__title">
            Créer un compte
          </h2>
          <span className="auth-card__line" aria-hidden="true" />
        </div>
      </div>

      <form
        className="auth-form"
        onSubmit={handleSubmit}
        noValidate
        aria-label="Formulaire de création de compte"
      >
        <div className="auth-form__row">
          <div className="auth-field">
            <label htmlFor="register-lastName" className="auth-field__label">
              NOM
            </label>
            <input
              id="register-lastName"
              name="lastName"
              type="text"
              autoComplete="family-name"
              placeholder="••••"
              maxLength={100}
              value={formData.lastName}
              onChange={handleChange}
              aria-label="Nom"
              className="auth-field__input"
            />
          </div>

          <div className="auth-field">
            <label htmlFor="register-firstName" className="auth-field__label">
              PRÉNOM
            </label>
            <input
              id="register-firstName"
              name="firstName"
              type="text"
              autoComplete="given-name"
              placeholder="••••"
              maxLength={100}
              value={formData.firstName}
              onChange={handleChange}
              aria-label="Prénom"
              className="auth-field__input"
            />
          </div>
        </div>

        <div className="auth-field">
          <label htmlFor="register-email" className="auth-field__label">
            ADRESSE EMAIL
          </label>
          <input
            id="register-email"
            name="email"
            type="email"
            autoComplete="email"
            inputMode="email"
            placeholder="••••••••"
            maxLength={320}
            value={formData.email}
            onChange={handleChange}
            aria-label="Adresse email"
            className="auth-field__input"
          />
        </div>

        <div className="auth-field">
          <label htmlFor="register-password" className="auth-field__label">
            MOT DE PASSE
          </label>
          <div className="auth-password-wrap">
            <input
              id="register-password"
              name="password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="new-password"
              placeholder="••••••••"
              value={formData.password}
              onChange={handleChange}
              aria-label="Mot de passe"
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
        </div>

        <div className="auth-field">
          <label htmlFor="register-confirmPassword" className="auth-field__label">
            CONFIRMER LE MOT DE PASSE
          </label>
          <div className="auth-password-wrap">
            <input
              id="register-confirmPassword"
              name="confirmPassword"
              type={showConfirmPassword ? 'text' : 'password'}
              autoComplete="new-password"
              placeholder="••••••••"
              value={formData.confirmPassword}
              onChange={handleChange}
              aria-label="Confirmer le mot de passe"
              className="auth-field__input auth-field__input--with-toggle"
            />
            <button
              type="button"
              className="auth-password-toggle"
              onClick={() => setShowConfirmPassword((prev) => !prev)}
              aria-label={
                showConfirmPassword
                  ? 'Masquer la confirmation du mot de passe'
                  : 'Afficher la confirmation du mot de passe'
              }
              aria-pressed={showConfirmPassword}
            >
              {showConfirmPassword ? (
                <EyeOff size={20} aria-hidden="true" />
              ) : (
                <Eye size={20} aria-hidden="true" />
              )}
            </button>
          </div>
        </div>

        <div className="auth-policy">
          <label htmlFor="register-acceptPolicy" className="auth-checkbox">
            <input
              id="register-acceptPolicy"
              name="acceptPolicy"
              type="checkbox"
              checked={formData.acceptPolicy}
              onChange={handleChange}
              aria-label="Accepter la politique de confidentialité de la colonie"
              className="auth-checkbox__input"
            />
            <span className="auth-checkbox__text">
              J&apos;accepte la{' '}
              <a
                href="#politique-confidentialite"
                className="auth-card__link"
                aria-label="Lire la politique de confidentialité de la colonie"
              >
                politique de confidentialité
              </a>{' '}
              de la colonie.
            </span>
          </label>
        </div>

        {/* TODO SECURITE : remettre disabled={!formData.acceptPolicy} quand la validation sera activée */}
        <button
          type="submit"
          className="auth-submit"
          aria-label="Créer mon compte"
        >
          Créer mon compte
        </button>

        <div className="auth-card__divider" aria-hidden="true" />

        <p className="auth-card__footer-text">
          Déjà membre ?{' '}
          <a
            href="#connexion"
            className="auth-card__link"
            aria-label="Aller à la page de connexion"
            onClick={(event) => {
              if (onNavigateToLogin) {
                event.preventDefault();
                onNavigateToLogin();
              }
            }}
          >
            Se connecter
          </a>
        </p>
      </form>
    </section>
  );
}
