import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { requestPasswordReset } from '../../api/authApi';
import { AuthCard } from '../../components/auth/AuthCard';
import { AuthField } from '../../components/auth/AuthField';
import { AuthLayout } from '../../components/layout/AuthLayout';
import { useForm } from '../../hooks/useForm';
import { PATHS } from '../../routes/paths';
import { normalizeEmail, validateEmail } from '../../utils/validation';

const SUCCESS_MESSAGE = 'Si cette adresse est associée à un compte, un email de réinitialisation sera envoyé.';

export function ForgotPasswordPage() {
  const [isSent, setIsSent] = useState(false);
  const { values, setValues, errors, serverError, isSubmitting, handleChange, submit } = useForm(
    { email: '' },
    (formValues) => ({ email: validateEmail(formValues.email) }),
  );

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setIsSent(false);
    void submit(async (formValues) => {
      await requestPasswordReset(normalizeEmail(formValues.email));
      setIsSent(true);
      setValues({ email: '' });
    });
  };

  return (
    <AuthLayout
      logoTarget={PATHS.login}
      hero={
        <div className="colony-hero__content">
          <p className="colony-hero__eyebrow">RÉCUPÉRATION DU COMPTE</p>
          <h1 className="colony-hero__title">
            Mot de passe
            <br />
            oublié ?
          </h1>
          <p className="colony-hero__subtitle">
            Indique ton adresse email pour recevoir un lien de réinitialisation de ton mot de passe.
          </p>
        </div>
      }
    >
      <div className="auth-stack">
        <AuthCard title="Réinitialisation">
          <form className="auth-form" onSubmit={handleSubmit} noValidate aria-label="Formulaire de mot de passe oublié" aria-busy={isSubmitting}>
            <AuthField
              label="ADRESSE EMAIL"
              name="email"
              type="email"
              autoComplete="email"
              placeholder="ton@email.com"
              value={values.email}
              onChange={handleChange}
              disabled={isSubmitting}
              error={errors.email ?? serverError ?? undefined}
            />

            {isSent && (
              <p role="status" className="auth-feedback auth-feedback--success">
                {SUCCESS_MESSAGE}
              </p>
            )}

            <button type="submit" className="auth-submit" disabled={isSubmitting}>
              {isSubmitting ? 'Envoi en cours…' : 'Envoyer le lien'}
            </button>

            <div className="auth-card__divider" aria-hidden="true" />

            <p className="auth-card__footer-text">
              Tu t&apos;en souviens ?{' '}
              <Link to={PATHS.login} className="auth-card__link">
                Retour à la connexion
              </Link>
            </p>
          </form>
        </AuthCard>
      </div>
    </AuthLayout>
  );
}
