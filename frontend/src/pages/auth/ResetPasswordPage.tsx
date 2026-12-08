import { useState, type FormEvent } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { resetPassword } from '../../api/authApi';
import { AuthCard } from '../../components/auth/AuthCard';
import { AuthField } from '../../components/auth/AuthField';
import { AuthLayout } from '../../components/layout/AuthLayout';
import { useForm } from '../../hooks/useForm';
import { PATHS } from '../../routes/paths';
import { PASSWORD_MIN_LENGTH, validateNewPassword, validatePasswordConfirmation } from '../../utils/validation';

const INITIAL_VALUES = { newPassword: '', confirmPassword: '' };

export function ResetPasswordPage() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token') ?? '';
  const [isDone, setIsDone] = useState(false);
  const { values, errors, serverError, isSubmitting, handleChange, submit } = useForm(INITIAL_VALUES, (formValues) => ({
    newPassword: validateNewPassword(formValues.newPassword),
    confirmPassword: validatePasswordConfirmation(formValues.newPassword, formValues.confirmPassword),
  }));

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    void submit(async (formValues) => {
      await resetPassword(token, formValues.newPassword);
      setIsDone(true);
    });
  };

  return (
    <AuthLayout
      logoTarget={PATHS.login}
      hero={
        <div className="colony-hero__content">
          <p className="colony-hero__eyebrow">RÉCUPÉRATION DU COMPTE</p>
          <h1 className="colony-hero__title">Nouveau mot de passe</h1>
          <p className="colony-hero__subtitle">Choisis un nouveau mot de passe pour retrouver l'accès à ton compte.</p>
        </div>
      }
    >
      <div className="auth-stack">
        <AuthCard title={isDone ? 'Terminé' : 'Réinitialisation'}>
          {isDone && (
            <div className="auth-form">
              <p role="status" className="auth-feedback auth-feedback--success">
                Ton mot de passe a été réinitialisé avec succès.
              </p>
              <Link to={PATHS.login} className="auth-submit">
                Se connecter
              </Link>
            </div>
          )}

          {!isDone && !token && (
            <div className="auth-form">
              <p role="alert" className="auth-feedback auth-feedback--error">
                Le lien ne contient aucun token de réinitialisation. Demande un nouveau lien.
              </p>
              <Link to={PATHS.forgotPassword} className="auth-submit">
                Demander un nouveau lien
              </Link>
              <div className="auth-card__divider" aria-hidden="true" />
              <p className="auth-card__footer-text">
                <Link to={PATHS.login} className="auth-card__link">
                  Retour à la connexion
                </Link>
              </p>
            </div>
          )}

          {!isDone && token && (
            <form className="auth-form" onSubmit={handleSubmit} noValidate aria-label="Formulaire de nouveau mot de passe" aria-busy={isSubmitting}>
              <AuthField
                label="NOUVEAU MOT DE PASSE"
                name="newPassword"
                isPassword
                autoComplete="new-password"
                placeholder={`${PASSWORD_MIN_LENGTH} caractères minimum`}
                value={values.newPassword}
                onChange={handleChange}
                disabled={isSubmitting}
                error={errors.newPassword}
              />
              <AuthField
                label="CONFIRMER LE MOT DE PASSE"
                name="confirmPassword"
                isPassword
                autoComplete="new-password"
                placeholder="Retape le mot de passe"
                value={values.confirmPassword}
                onChange={handleChange}
                disabled={isSubmitting}
                error={errors.confirmPassword}
              />

              {serverError && (
                <p role="alert" className="auth-server-error">
                  {serverError}
                </p>
              )}

              <button type="submit" className="auth-submit" disabled={isSubmitting}>
                {isSubmitting ? 'Réinitialisation…' : 'Changer le mot de passe'}
              </button>

              <div className="auth-card__divider" aria-hidden="true" />

              <p className="auth-card__footer-text">
                <Link to={PATHS.login} className="auth-card__link">
                  Retour à la connexion
                </Link>
              </p>
            </form>
          )}
        </AuthCard>
      </div>
    </AuthLayout>
  );
}
