import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { forgotPassword } from '../services/authService';

export default function MotDePasseOublie() {
  const [email, setEmail] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [successMessage, setSuccessMessage] = useState('');
  const [errorMessage, setErrorMessage] = useState('');

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    setSuccessMessage('');
    setErrorMessage('');

    const normalizedEmail = email.trim().toLowerCase();

    if (!normalizedEmail) {
      setErrorMessage('Veuillez saisir votre adresse email.');
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
      setErrorMessage("Le format de l'adresse email n'est pas valide.");
      return;
    }

    setIsSubmitting(true);

    try {
      await forgotPassword({ email: normalizedEmail });

      setSuccessMessage(
        'Si cette adresse est associée à un compte, un email de réinitialisation sera envoyé.'
      );
      setEmail('');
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
              <span className="colony-brand-link__title">La Colonie</span>
              <span className="colony-brand-link__sub">Le dernier refuge</span>
            </span>
          </Link>
        </header>

        <hr className="colony-divider" />

        <section className="colony-main">
          <div className="colony-hero__content">
            <p className="colony-hero__eyebrow">RÉCUPÉRATION DU COMPTE</p>

            <h1 className="colony-hero__title">
              Mot de passe
              <br />
              oublié ?
            </h1>

            <p className="colony-hero__subtitle">
              Indique ton adresse email pour recevoir un lien de
              réinitialisation de ton mot de passe.
            </p>
          </div>

          <div className="colony-form-column">
            <div className="auth-stack">
              <section className="auth-card" aria-labelledby="forgot-card-title">
                <span className="auth-card__rivet auth-card__rivet--tl" aria-hidden="true" />
                <span className="auth-card__rivet auth-card__rivet--tr" aria-hidden="true" />
                <span className="auth-card__rivet auth-card__rivet--bl" aria-hidden="true" />
                <span className="auth-card__rivet auth-card__rivet--br" aria-hidden="true" />

                <div className="auth-card__header">
                  <div className="auth-card__heading">
                    <span className="auth-card__line" aria-hidden="true" />
                    <h2 id="forgot-card-title" className="auth-card__title">
                      Réinitialisation
                    </h2>
                    <span className="auth-card__line" aria-hidden="true" />
                  </div>
                </div>

                <form
                  className="auth-form"
                  onSubmit={handleSubmit}
                  noValidate
                  aria-label="Formulaire de mot de passe oublié"
                  aria-busy={isSubmitting}
                >
                  <div className="auth-field">
                    <label htmlFor="forgot-email" className="auth-field__label">
                      ADRESSE EMAIL
                    </label>
                    <input
                      id="forgot-email"
                      type="email"
                      className="auth-field__input"
                      value={email}
                      onChange={(event) => setEmail(event.target.value)}
                      placeholder="ton@email.com"
                      autoComplete="email"
                      disabled={isSubmitting}
                      aria-invalid={Boolean(errorMessage)}
                      aria-describedby={errorMessage ? 'forgot-email-error' : undefined}
                    />
                    {errorMessage && (
                      <p id="forgot-email-error" role="alert" className="auth-field__error">
                        {errorMessage}
                      </p>
                    )}
                  </div>

                  {successMessage && (
                    <p role="status" className="auth-feedback auth-feedback--success">
                      {successMessage}
                    </p>
                  )}

                  <button type="submit" className="auth-submit" disabled={isSubmitting}>
                    {isSubmitting ? 'Envoi en cours…' : 'Envoyer le lien'}
                  </button>

                  <div className="auth-card__divider" aria-hidden="true" />

                  <p className="auth-card__footer-text">
                    Tu t&apos;en souviens ?{' '}
                    <Link to="/connexion" className="auth-card__link">
                      Retour à la connexion
                    </Link>
                  </p>
                </form>
              </section>
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}