import type { FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { register } from '../../api/authApi';
import { useForm } from '../../hooks/useForm';
import { usePageTransition } from '../../hooks/usePageTransition';
import { PATHS } from '../../routes/paths';
import type { PendingAuthState, RegisterPayload } from '../../types/auth';
import {
  isBlank,
  normalizeEmail,
  validateEmail,
  validateNewPassword,
  validatePasswordConfirmation,
  type FieldErrors,
} from '../../utils/validation';
import { AuthCard } from './AuthCard';
import { AuthField } from './AuthField';

interface RegisterValues extends RegisterPayload {
  confirmPassword: string;
  acceptPolicy: boolean;
}

const INITIAL_VALUES: RegisterValues = {
  lastName: '',
  firstName: '',
  email: '',
  password: '',
  confirmPassword: '',
  acceptPolicy: false,
};

function validate(values: RegisterValues): FieldErrors<RegisterValues> {
  return {
    lastName: isBlank(values.lastName) ? 'Le nom est obligatoire.' : undefined,
    firstName: isBlank(values.firstName) ? 'Le prénom est obligatoire.' : undefined,
    email: validateEmail(values.email),
    password: validateNewPassword(values.password),
    confirmPassword: validatePasswordConfirmation(values.password, values.confirmPassword),
    acceptPolicy: values.acceptPolicy ? undefined : 'Tu dois accepter la politique de confidentialité.',
  };
}

export function RegisterForm() {
  const navigate = useNavigate();
  const navigateWithTransition = usePageTransition();
  const { values, errors, serverError, isSubmitting, handleChange, submit } = useForm(INITIAL_VALUES, validate);

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    void submit(async (formValues) => {
      const payload: RegisterPayload = {
        lastName: formValues.lastName.trim(),
        firstName: formValues.firstName.trim(),
        email: normalizeEmail(formValues.email),
        password: formValues.password,
      };
      const response = await register(payload);
      const state: PendingAuthState = { email: payload.email, userId: response.user?.id };
      navigate(PATHS.emailVerification, { state });
    });
  };

  return (
    <AuthCard title="Créer un compte">
      <form className="auth-form" onSubmit={handleSubmit} noValidate aria-label="Formulaire de création de compte" aria-busy={isSubmitting}>
        <div className="auth-form__row">
          <AuthField
            label="NOM"
            name="lastName"
            autoComplete="family-name"
            placeholder="••••"
            maxLength={100}
            value={values.lastName}
            onChange={handleChange}
            error={errors.lastName}
          />
          <AuthField
            label="PRÉNOM"
            name="firstName"
            autoComplete="given-name"
            placeholder="••••"
            maxLength={100}
            value={values.firstName}
            onChange={handleChange}
            error={errors.firstName}
          />
        </div>

        <AuthField
          label="ADRESSE EMAIL"
          name="email"
          type="email"
          autoComplete="email"
          inputMode="email"
          placeholder="••••••••"
          maxLength={320}
          value={values.email}
          onChange={handleChange}
          error={errors.email}
        />

        <AuthField
          label="MOT DE PASSE"
          name="password"
          isPassword
          autoComplete="new-password"
          placeholder="••••••••"
          value={values.password}
          onChange={handleChange}
          error={errors.password}
        />

        <AuthField
          label="CONFIRMER LE MOT DE PASSE"
          name="confirmPassword"
          isPassword
          autoComplete="new-password"
          placeholder="••••••••"
          value={values.confirmPassword}
          onChange={handleChange}
          error={errors.confirmPassword}
        />

        <div className="auth-policy">
          <label className="auth-checkbox">
            <input
              name="acceptPolicy"
              type="checkbox"
              checked={values.acceptPolicy}
              onChange={handleChange}
              aria-invalid={Boolean(errors.acceptPolicy)}
              className="auth-checkbox__input"
            />
            <span className="auth-checkbox__text">
              J&apos;accepte la{' '}
              <Link to={PATHS.privacy} className="auth-card__link">
                politique de confidentialité
              </Link>{' '}
              de la colonie.
            </span>
          </label>
          {errors.acceptPolicy && <p className="auth-field__error">{errors.acceptPolicy}</p>}
        </div>

        {serverError && (
          <p className="auth-server-error" role="alert">
            {serverError}
          </p>
        )}

        <button type="submit" className="auth-submit" disabled={isSubmitting}>
          {isSubmitting ? 'Création en cours…' : 'Créer mon compte'}
        </button>

        <div className="auth-card__divider" aria-hidden="true" />

        <p className="auth-card__footer-text">
          Déjà membre ?{' '}
          <a
            href={PATHS.login}
            className="auth-card__link"
            onClick={(event) => {
              event.preventDefault();
              navigateWithTransition(PATHS.login);
            }}
          >
            Se connecter
          </a>
        </p>
      </form>
    </AuthCard>
  );
}
