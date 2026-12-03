
import { useEffect, useState, type FormEvent } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  verify2FACode,
  resend2FA,
} from '../services/authService';
import '../styles/verification-email.css';

const RESEND_COOLDOWN_S = 30;

interface VerificationState {
  userId?: string;
  email?: string;
}

export default function Verification2FA() {
  const location = useLocation();
  const navigate = useNavigate();

  const state = location.state as VerificationState | null;

  const userId =
    state?.userId ??
    sessionStorage.getItem('pending2FAUserId') ??
    '';

  const email =
    state?.email ??
    sessionStorage.getItem('pending2FAEmail') ??
    '';

  const [code, setCode] = useState('');
  const [isVerifying, setIsVerifying] = useState(false);
  const [isResending, setIsResending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [cooldown, setCooldown] = useState(0);

  useEffect(() => {
    if (cooldown <= 0) return;

    const timer = window.setTimeout(
      () => setCooldown((value) => value - 1),
      1000
    );

    return () => window.clearTimeout(timer);
  }, [cooldown]);

  const handleCodeChange = (value: string) => {
    setCode(value.replace(/\D/g, '').slice(0, 6));
    setError(null);
    setMessage(null);
  };

  const handleVerify = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!userId) {
      setError("Identifiant utilisateur introuvable. Recommence la connexion.");
      return;
    }

    if (code.length !== 6) {
      setError('Le code doit contenir exactement 6 chiffres.');
      return;
    }

    setIsVerifying(true);
    setError(null);
    setMessage(null);

    try {
      await verify2FACode({
        userId,
        code,
      });

      sessionStorage.removeItem('pending2FAUserId');
      sessionStorage.removeItem('pending2FAEmail');

      navigate('/');
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Impossible de vérifier le code.'
      );
    } finally {
      setIsVerifying(false);
    }
  };

  const handleResend = async () => {
    if (!userId || isResending || cooldown > 0) return;

    setIsResending(true);
    setError(null);
    setMessage(null);

    try {
      await resend2FA({ userId });

      setMessage('Un nouveau code a été envoyé.');
      setCooldown(RESEND_COOLDOWN_S);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Impossible d'envoyer un nouveau code."
      );
    } finally {
      setIsResending(false);
    }
  };

  if (!userId) {
    return (
      <main className="contenu-page">
        <div className="entete-page">
          <p className="surtitre">Le dernier refuge</p>
          <h1 className="titre-page">Vérification</h1>
        </div>

        <div className="contenu verification">
          <section className="carte rivete verification__carte">
            <span className="rivets" aria-hidden="true" />

            <p className="verification__texte">
              Aucune connexion en attente de vérification.
            </p>

            <Link
              to="/connexion"
              className="bouton bouton--plein bouton--large"
            >
              Retour à la connexion
            </Link>
          </section>
        </div>
      </main>
    );
  }

  return (
    <main className="contenu-page">
      <div className="entete-page">
        <p className="surtitre">Le dernier refuge</p>
        <h1 className="titre-page">Vérification de sécurité</h1>
      </div>

      <div className="contenu verification">
        <section
          className="carte rivete verification__carte"
          aria-labelledby="verification-2fa-titre"
        >
          <span className="rivets" aria-hidden="true" />

          <div className="verification__icone" aria-hidden="true">
            <svg width="56" height="56" viewBox="0 0 56 56" fill="none">
              <rect
                x="12"
                y="24"
                width="32"
                height="25"
                rx="4"
                stroke="#daa078"
                strokeWidth="2.5"
              />
              <path
                d="M19 24v-7a9 9 0 0 1 18 0v7"
                stroke="#daa078"
                strokeWidth="2.5"
              />
              <circle cx="28" cy="36" r="3" fill="#daa078" />
            </svg>
          </div>

          <h2
            id="verification-2fa-titre"
            className="titre-carte"
          >
            Confirme ton identité
          </h2>

          <p className="verification__texte">
            Saisis le code à 6 chiffres envoyé à
            <br />
            <strong className="verification__email">
              {email || 'ton adresse email'}
            </strong>
          </p>

          <form onSubmit={handleVerify}>
            <div className="auth-field">
              <label
                htmlFor="verification-code"
                className="auth-field__label"
              >
                CODE DE VÉRIFICATION
              </label>

              <input
                id="verification-code"
                name="code"
                type="text"
                inputMode="numeric"
                autoComplete="one-time-code"
                pattern="[0-9]{6}"
                maxLength={6}
                placeholder="000000"
                value={code}
                onChange={(event) =>
                  handleCodeChange(event.target.value)
                }
                disabled={isVerifying}
                required
                aria-label="Code de vérification à six chiffres"
                aria-invalid={Boolean(error)}
                className="auth-field__input"
              />
            </div>

            {error && (
              <p className="verification__erreur" role="alert">
                {error}
              </p>
            )}

            {message && (
              <p className="verification__succes" role="status">
                {message}
              </p>
            )}

            <button
              type="submit"
              className="bouton bouton--plein bouton--large"
              disabled={isVerifying || code.length !== 6}
            >
              {isVerifying
                ? 'Vérification en cours…'
                : 'Valider le code'}
            </button>
          </form>

          <hr className="separateur" />

          <div className="verification__renvoi">
            <p className="verification__aide">
              Tu n'as pas reçu ton code ?
            </p>

            <button
              type="button"
              className="bouton bouton--pointille bouton--large"
              onClick={handleResend}
              disabled={isResending || cooldown > 0}
            >
              {isResending
                ? 'Envoi en cours…'
                : cooldown > 0
                  ? `Renvoyer un code (${cooldown} s)`
                  : 'Renvoyer un code'}
            </button>
          </div>

          <Link
            to="/connexion"
            className="bouton bouton--contour bouton--large"
          >
            Retour à la connexion
          </Link>
        </section>
      </div>
    </main>
  );
}
