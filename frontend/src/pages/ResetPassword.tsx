import { useState, type FormEvent } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { resetPassword } from '../services/authService';
import '../styles/reset-password.css';

const PASSWORD_MIN_LENGTH = 8;

export default function ResetPassword() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token') ?? '';

  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [successMessage, setSuccessMessage] = useState('');
  const [errorMessage, setErrorMessage] = useState('');

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    setErrorMessage('');
    setSuccessMessage('');

    if (!token) {
      setErrorMessage(
        'Le lien de réinitialisation est invalide ou incomplet.'
      );
      return;
    }

    if (newPassword.length < PASSWORD_MIN_LENGTH) {
      setErrorMessage(
        `Le mot de passe doit contenir au moins ${PASSWORD_MIN_LENGTH} caractères.`
      );
      return;
    }

    if (newPassword !== confirmPassword) {
      setErrorMessage('Les mots de passe ne correspondent pas.');
      return;
    }

    setIsSubmitting(true);

    try {
      await resetPassword({
        token,
        newPassword,
      });

      setSuccessMessage(
        'Ton mot de passe a été réinitialisé avec succès.'
      );

      setNewPassword('');
      setConfirmPassword('');
    } catch (error) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : 'Une erreur est survenue. Réessaie plus tard.'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <main className="colony-auth-page">
      <div className="colony-auth-shell">
        <header className="colony-header">
          <Link to="/connexion" className="colony-brand-link">
            <span className="colony-logo" aria-hidden="true">
              Logo
            </span>

            <span className="colony-brand-link__text">
              <span className="colony-brand-link__title">
                La Colonie
              </span>
              <span className="colony-brand-link__sub">
                Le dernier refuge
              </span>
            </span>
          </Link>
        </header>

        <hr className="colony-divider" />

        <section className="colony-main">
          <div className="colony-hero__content">
            <p className="colony-hero__eyebrow">
              RÉCUPÉRATION DU COMPTE
            </p>

            <h1 className="colony-hero__title">
              Nouveau mot de passe
            </h1>

            <p className="colony-hero__subtitle">
              Choisis un nouveau mot de passe pour retrouver
              l'accès à ton compte.
            </p>
          </div>

          <div className="colony-form-column">
            <div className="auth-stack">
              <section className="auth-card" aria-labelledby="reset-card-title">
                <span className="auth-card__rivet auth-card__rivet--tl" aria-hidden="true" />
                <span className="auth-card__rivet auth-card__rivet--tr" aria-hidden="true" />
                <span className="auth-card__rivet auth-card__rivet--bl" aria-hidden="true" />
                <span className="auth-card__rivet auth-card__rivet--br" aria-hidden="true" />

                <div className="auth-card__header">
                  <div className="auth-card__heading">
                    <span className="auth-card__line" aria-hidden="true" />
                    <h2 id="reset-card-title" className="auth-card__title">
                      {successMessage ? 'Terminé' : 'Réinitialisation'}
                    </h2>
                    <span className="auth-card__line" aria-hidden="true" />
                  </div>
                </div>

                {successMessage ? (
                  <div className="auth-form">
                    <p role="status" className="auth-feedback auth-feedback--success">
                      {successMessage}
                    </p>
                    <Link to="/connexion" className="auth-submit">
                      Se connecter
                    </Link>
                  </div>
                ) : !token ? (
                  <div className="auth-form">
                    <p role="alert" className="auth-feedback auth-feedback--error">
                      Le lien ne contient aucun token de réinitialisation. Demande un nouveau lien.
                    </p>
                    <Link to="/mot-de-passe-oublie" className="auth-submit">
                      Demander un nouveau lien
                    </Link>
                    <div className="auth-card__divider" aria-hidden="true" />
                    <p className="auth-card__footer-text">
                      <Link to="/connexion" className="auth-card__link">
                        Retour à la connexion
                      </Link>
                    </p>
                  </div>
                ) : (
                  <form
                    className="auth-form"
                    onSubmit={handleSubmit}
                    noValidate
                    aria-label="Formulaire de nouveau mot de passe"
                    aria-busy={isSubmitting}
                  >
                    <div className="auth-field">
                      <label htmlFor="new-password" className="auth-field__label">
                        NOUVEAU MOT DE PASSE
                      </label>
                      <input
                        id="new-password"
                        type="password"
                        className="auth-field__input"
                        value={newPassword}
                        onChange={(event) => setNewPassword(event.target.value)}
                        placeholder={`${PASSWORD_MIN_LENGTH} caractères minimum`}
                        autoComplete="new-password"
                        disabled={isSubmitting}
                        aria-invalid={Boolean(errorMessage)}
                        aria-describedby={errorMessage ? 'reset-error' : undefined}
                      />
                    </div>

                    <div className="auth-field">
                      <label htmlFor="confirm-password" className="auth-field__label">
                        CONFIRMER LE MOT DE PASSE
                      </label>
                      <input
                        id="confirm-password"
                        type="password"
                        className="auth-field__input"
                        value={confirmPassword}
                        onChange={(event) => setConfirmPassword(event.target.value)}
                        placeholder="Retape le mot de passe"
                        autoComplete="new-password"
                        disabled={isSubmitting}
                        aria-invalid={Boolean(errorMessage)}
                        aria-describedby={errorMessage ? 'reset-error' : undefined}
                      />
                    </div>

                    {errorMessage && (
                      <p id="reset-error" role="alert" className="auth-server-error">
                        {errorMessage}
                      </p>
                    )}

                    <button type="submit" className="auth-submit" disabled={isSubmitting}>
                      {isSubmitting ? 'Réinitialisation…' : 'Changer le mot de passe'}
                    </button>

                    <div className="auth-card__divider" aria-hidden="true" />

                    <p className="auth-card__footer-text">
                      <Link to="/connexion" className="auth-card__link">
                        Retour à la connexion
                      </Link>
                    </p>
                  </form>
                )}
              </section>
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}