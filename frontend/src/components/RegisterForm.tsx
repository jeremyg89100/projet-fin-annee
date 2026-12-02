import { useState, type ChangeEvent, type FormEvent } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import { useNavigate } from 'react-router-dom'; 
// TODO BACKEND : réactiver l'import quand l'endpoint POST /registerForm est prêt
// import { submitRegisterForm } from '../services/authService';
import { simulateRegister } from '../services/authSimulation';
import type { RegisterFormPayload, RegisterFormValues } from '../types/auth.types';


interface RegisterFormProps {
  /** Appelé à la soumission pour naviguer vers l'accueil */
  onSuccess?: (payload: RegisterFormPayload) => void;
  onNavigateToLogin?: () => void;
}

type RegisterFormErrors = Partial<Record<keyof RegisterFormValues, string>>;

const INITIAL_FORM: RegisterFormValues = {
  lastName: '',
  firstName: '',
  email: '',
  password: '',
  confirmPassword: '',
  acceptPolicy: false,
};

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PASSWORD_MIN_LENGTH = 5;

function validateRegister(values: RegisterFormValues): RegisterFormErrors {
  const errors: RegisterFormErrors = {};
  const email = values.email.trim();

  if (!values.lastName.trim()) errors.lastName = 'Le nom est obligatoire.';
  if (!values.firstName.trim()) errors.firstName = 'Le prénom est obligatoire.';

  if (!email) errors.email = "L'adresse email est obligatoire.";
  else if (!EMAIL_REGEX.test(email)) errors.email = "Le format de l'adresse email n'est pas valide.";

  if (!values.password) errors.password = 'Le mot de passe est obligatoire.';
  else if (values.password.length < PASSWORD_MIN_LENGTH)
    errors.password = `Le mot de passe doit contenir au moins ${PASSWORD_MIN_LENGTH} caractères.`;

  if (!values.confirmPassword) errors.confirmPassword = 'Confirme ton mot de passe.';
  else if (values.confirmPassword !== values.password)
    errors.confirmPassword = 'Les deux mots de passe ne correspondent pas.';

  if (!values.acceptPolicy) errors.acceptPolicy = 'Tu dois accepter la politique de confidentialité.';

  return errors;
}

export function RegisterForm({ onNavigateToLogin }: RegisterFormProps) {
  const navigate = useNavigate();
  const [formData, setFormData] = useState<RegisterFormValues>(INITIAL_FORM);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [errors, setErrors] = useState<RegisterFormErrors>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Met à jour un champ texte ou la checkbox selon le type d'input
  const handleChange = (event: ChangeEvent<HTMLInputElement>) => {
    const { name, value, type, checked } = event.target;
    const fieldName = name as keyof RegisterFormValues;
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

    const validationErrors = validateRegister(formData);
    setErrors(validationErrors);
    if (Object.keys(validationErrors).length > 0) return;

    const payload: RegisterFormPayload = {
      lastName: formData.lastName.trim(),
      firstName: formData.firstName.trim(),
      email: formData.email.trim().toLowerCase(),
      password: formData.password,
    };

    setIsSubmitting(true);
    setServerError(null);

    try {
      // TODO BACKEND : remplacer la simulation par l'appel POST /registerForm
      // await submitRegisterForm(payload);
      await simulateRegister(payload);
            sessionStorage.setItem('pendingEmail', payload.email);
      navigate('/verification', { state: { email: payload.email } });
    } catch (error) {
      setServerError(error instanceof Error ? error.message : 'Erreur réseau, réessaie plus tard.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const describedBy = (field: keyof RegisterFormValues) =>
    errors[field] ? `register-${field}-error` : undefined;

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
        aria-busy={isSubmitting}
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
              aria-invalid={Boolean(errors.lastName)}
              aria-describedby={describedBy('lastName')}
              className="auth-field__input"
            />
            {errors.lastName && (
              <p id="register-lastName-error" className="auth-field__error">
                {errors.lastName}
              </p>
            )}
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
              aria-invalid={Boolean(errors.firstName)}
              aria-describedby={describedBy('firstName')}
              className="auth-field__input"
            />
            {errors.firstName && (
              <p id="register-firstName-error" className="auth-field__error">
                {errors.firstName}
              </p>
            )}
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
            aria-invalid={Boolean(errors.email)}
            aria-describedby={describedBy('email')}
            className="auth-field__input"
          />
          {errors.email && (
            <p id="register-email-error" className="auth-field__error">
              {errors.email}
            </p>
          )}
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
              aria-invalid={Boolean(errors.password)}
              aria-describedby={describedBy('password')}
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
            <p id="register-password-error" className="auth-field__error">
              {errors.password}
            </p>
          )}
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
              aria-invalid={Boolean(errors.confirmPassword)}
              aria-describedby={describedBy('confirmPassword')}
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
          {errors.confirmPassword && (
            <p id="register-confirmPassword-error" className="auth-field__error">
              {errors.confirmPassword}
            </p>
          )}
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
              aria-invalid={Boolean(errors.acceptPolicy)}
              aria-describedby={describedBy('acceptPolicy')}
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
          {errors.acceptPolicy && (
            <p id="register-acceptPolicy-error" className="auth-field__error">
              {errors.acceptPolicy}
            </p>
          )}
        </div>

        {serverError && (
          <p className="auth-server-error" role="alert">
            {serverError}
          </p>
        )}

        <button
          type="submit"
          className="auth-submit"
          aria-label="Créer mon compte"
          disabled={isSubmitting}
        >
          {isSubmitting ? 'Création en cours…' : 'Créer mon compte'}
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