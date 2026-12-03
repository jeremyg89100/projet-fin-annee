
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
            <form onSubmit={handleSubmit}>
              <div className="colony-form-group">
                <label htmlFor="forgot-email">Adresse email</label>
                <input
                  id="forgot-email"
                  type="email"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  placeholder="ton@email.com"
                  autoComplete="email"
                  required
                  disabled={isSubmitting}
                />
              </div>

              {errorMessage && (
                <p role="alert" className="colony-form-error">
                  {errorMessage}
                </p>
              )}

              {successMessage && (
                <p role="status" className="colony-form-success">
                  {successMessage}
                </p>
              )}

              <button type="submit" disabled={isSubmitting}>
                {isSubmitting
                  ? 'Envoi en cours...'
                  : 'Envoyer le lien de réinitialisation'}
              </button>

              <p>
                <Link to="/connexion">
                  Retour à la connexion
                </Link>
              </p>
            </form>
          </div>
        </section>
      </div>
    </main>
  );
}
