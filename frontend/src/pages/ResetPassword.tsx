
import { useState, type FormEvent } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { resetPassword } from '../services/authService';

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
            {!successMessage ? (
              <form onSubmit={handleSubmit}>
                <div className="colony-form-group">
                  <label htmlFor="new-password">
                    Nouveau mot de passe
                  </label>

                  <input
                    id="new-password"
                    type="password"
                    value={newPassword}
                    onChange={(event) =>
                      setNewPassword(event.target.value)
                    }
                    placeholder="Nouveau mot de passe"
                    autoComplete="new-password"
                    required
                    disabled={isSubmitting || !token}
                  />
                </div>

                <div className="colony-form-group">
                  <label htmlFor="confirm-password">
                    Confirmer le mot de passe
                  </label>

                  <input
                    id="confirm-password"
                    type="password"
                    value={confirmPassword}
                    onChange={(event) =>
                      setConfirmPassword(event.target.value)
                    }
                    placeholder="Confirmer le mot de passe"
                    autoComplete="new-password"
                    required
                    disabled={isSubmitting || !token}
                  />
                </div>

                {errorMessage && (
                  <p role="alert" className="colony-form-error">
                    {errorMessage}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={isSubmitting || !token}
                >
                  {isSubmitting
                    ? 'Réinitialisation en cours...'
                    : 'Réinitialiser mon mot de passe'}
                </button>
              </form>
            ) : (
              <div>
                <p role="status" className="colony-form-success">
                  {successMessage}
                </p>

                <Link to="/connexion">
                  Retour à la connexion
                </Link>
              </div>
            )}

            {!token && !successMessage && (
              <p role="alert" className="colony-form-error">
                Le lien ne contient aucun token de réinitialisation.
                Demande un nouveau lien.
              </p>
            )}

            <p>
              <Link to="/connexion">
                Retour à la connexion
              </Link>
            </p>
          </div>
        </section>
      </div>
    </main>
  );
}
