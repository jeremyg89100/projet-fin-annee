
import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { resendVerificationEmail } from '../services/authService';
import '../styles/verification-email.css';

const RESEND_COOLDOWN_S = 30;

interface VerificationEmailState {
  email?: string;
}

export default function VerificationEmail() {
  const location = useLocation();

  const email =
    (location.state as VerificationEmailState | null)?.email ?? '';

  const [isResending, setIsResending] = useState(false);
  const [resendMessage, setResendMessage] = useState<string | null>(null);
  const [resendError, setResendError] = useState<string | null>(null);
  const [cooldown, setCooldown] = useState(0);

  useEffect(() => {
    if (cooldown <= 0) return;

    const timer = window.setTimeout(
      () => setCooldown((s) => s - 1),
      1000
    );

    return () => window.clearTimeout(timer);
  }, [cooldown]);

  const handleResend = async () => {
    if (isResending || cooldown > 0) return;

    if (!email) {
      setResendError(
        'Adresse email introuvable. Recommence ton inscription.'
      );
      return;
    }

    setIsResending(true);
    setResendMessage(null);
    setResendError(null);

    try {
      await resendVerificationEmail({ email });

      setResendMessage(
        `Un nouveau mail a été envoyé à ${email}.`
      );
      setCooldown(RESEND_COOLDOWN_S);
    } catch (error) {
      setResendError(
        error instanceof Error
          ? error.message
          : 'Erreur réseau, réessaie plus tard.'
      );
    } finally {
      setIsResending(false);
    }
  };

  if (!email) {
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
              Aucune inscription en attente de confirmation.
            </p>
            <Link
              to="/inscription"
              className="bouton bouton--plein bouton--large"
            >
              Créer un compte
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
        <h1 className="titre-page">Vérifie tes mails</h1>
      </div>

      <div className="contenu verification">
        <section
          className="carte rivete verification__carte"
          aria-labelledby="verification-titre"
        >
          <span className="rivets" aria-hidden="true" />

          <div className="verification__icone" aria-hidden="true">
            <svg width="56" height="56" viewBox="0 0 56 56" fill="none">
              <rect
                x="6"
                y="12"
                width="44"
                height="32"
                rx="4"
                stroke="#daa078"
                strokeWidth="2.5"
              />
              <path
                d="M8 15l20 15 20-15"
                stroke="#daa078"
                strokeWidth="2.5"
                strokeLinejoin="round"
              />
            </svg>
          </div>

          <h2 id="verification-titre" className="titre-carte">
            Compte en attente de confirmation
          </h2>

          <p className="verification__texte">
            Un mail de confirmation a été envoyé à
            <br />
            <strong className="verification__email">{email}</strong>
          </p>

          <p className="verification__aide">
            Clique sur le lien contenu dans ce mail pour activer ton compte.
            Tu pourras ensuite te connecter.
          </p>

          <hr className="separateur" />

          <div className="verification__renvoi">
            <p className="verification__aide">
              Tu n'as rien reçu ? Pense à regarder dans tes spams.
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
                  ? `Renvoyer un mail (${cooldown} s)`
                  : 'Renvoyer un mail'}
            </button>

            {resendMessage && (
              <p className="verification__succes" role="status">
                {resendMessage}
              </p>
            )}

            {resendError && (
              <p className="verification__erreur" role="alert">
                {resendError}
              </p>
            )}
          </div>

          <Link
            to="/connexion"
            className="bouton bouton--contour bouton--large"
          >
            J'ai confirmé, me connecter
          </Link>
        </section>
      </div>
    </main>
  );
}
