import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Link, useLocation, useSearchParams } from 'react-router-dom';
import { resendVerificationEmail, resendVerificationLink, verifyEmailToken } from '../../api/authApi';
import { PageHeader } from '../../components/ui/PageHeader';
import { useCountdown } from '../../hooks/useCountdown';
import { PATHS } from '../../routes/paths';
import type { PendingAuthState } from '../../types/auth';
import { getErrorMessage } from '../../utils/errors';
import '../../styles/pages/email-verification.css';

const RESEND_COOLDOWN_SECONDS = 30;

/**
 * Deux usages :
 * - avec `?token=` (lien reçu par mail) : confirme l'adresse ;
 * - sans token (après inscription ou connexion refusée) : page d'attente avec « Renvoyer un mail ».
 */
export function EmailVerificationPage() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token');

  return token ? <ConfirmEmailLink token={token} /> : <WaitingForConfirmation />;
}

type LinkStatus = 'pending' | 'confirmed' | 'failed';

function ConfirmEmailLink({ token }: { token: string }) {
  const [status, setStatus] = useState<LinkStatus>('pending');
  const [error, setError] = useState<string | null>(null);
  const hasStarted = useRef(false);

  useEffect(() => {
    // Le lien est à usage unique : on ne l'envoie qu'une fois, même si React relance l'effet.
    if (hasStarted.current) return;
    hasStarted.current = true;

    verifyEmailToken(token)
      .then(() => setStatus('confirmed'))
      .catch((verifyError) => {
        setError(getErrorMessage(verifyError, 'Ce lien de confirmation est invalide ou a expiré.'));
        setStatus('failed');
      });
  }, [token]);

  return (
    <VerificationShell title="Vérification">
      <section className="carte rivete verification__carte" aria-live="polite">
        <span className="rivets" aria-hidden="true" />

        {status === 'pending' && (
          <p className="verification__texte" role="status">
            Vérification de ton adresse mail…
          </p>
        )}

        {status === 'confirmed' && (
          <>
            <h2 className="titre-carte">Adresse mail confirmée</h2>
            <p className="verification__texte">Ton compte est activé, bienvenue dans la colonie.</p>
            <Link to={PATHS.login} className="bouton bouton--plein bouton--large">
              Se connecter
            </Link>
          </>
        )}

        {status === 'failed' && (
          <>
            <h2 className="titre-carte">Confirmation impossible</h2>
            <p className="verification__erreur" role="alert">
              {error}
            </p>
            <Link to={PATHS.login} className="bouton bouton--contour bouton--large">
              Retour à la connexion
            </Link>
          </>
        )}
      </section>
    </VerificationShell>
  );
}

function WaitingForConfirmation() {
  const location = useLocation();
  const { email = '', userId = '' } = (location.state as PendingAuthState | null) ?? {};
  const cooldown = useCountdown();
  const [isResending, setIsResending] = useState(false);
  const [resendMessage, setResendMessage] = useState<string | null>(null);
  const [resendError, setResendError] = useState<string | null>(null);

  if (!email) {
    return (
      <VerificationShell title="Vérification">
        <section className="carte rivete verification__carte">
          <span className="rivets" aria-hidden="true" />
          <p className="verification__texte">Aucune inscription en attente de confirmation.</p>
          <Link to={PATHS.register} className="bouton bouton--plein bouton--large">
            Créer un compte
          </Link>
        </section>
      </VerificationShell>
    );
  }

  const handleResend = async () => {
    if (isResending || cooldown.isRunning) return;
    setIsResending(true);
    setResendMessage(null);
    setResendError(null);

    try {
      // Juste après l'inscription on connaît l'id ; après une connexion refusée, seulement l'email.
      await (userId ? resendVerificationLink(userId) : resendVerificationEmail(email));
      setResendMessage(`Un nouveau mail a été envoyé à ${email}.`);
      cooldown.start(RESEND_COOLDOWN_SECONDS);
    } catch (error) {
      setResendError(getErrorMessage(error));
    } finally {
      setIsResending(false);
    }
  };

  return (
    <VerificationShell title="Vérifie tes mails">
      <section className="carte rivete verification__carte" aria-labelledby="verification-title">
        <span className="rivets" aria-hidden="true" />

        <div className="verification__icone" aria-hidden="true">
          <svg width="56" height="56" viewBox="0 0 56 56" fill="none">
            <rect x="6" y="12" width="44" height="32" rx="4" stroke="#daa078" strokeWidth="2.5" />
            <path d="M8 15l20 15 20-15" stroke="#daa078" strokeWidth="2.5" strokeLinejoin="round" />
          </svg>
        </div>

        <h2 id="verification-title" className="titre-carte">
          Compte en attente de confirmation
        </h2>

        <p className="verification__texte">
          Un mail de confirmation a été envoyé à
          <br />
          <strong className="verification__email">{email}</strong>
        </p>
        <p className="verification__aide">
          Clique sur le lien contenu dans ce mail pour activer ton compte. Tu pourras ensuite te connecter.
        </p>

        <hr className="separateur" />

        <div className="verification__renvoi">
          <p className="verification__aide">Tu n'as rien reçu ? Pense à regarder dans tes spams.</p>
          <button
            type="button"
            className="bouton bouton--pointille bouton--large"
            onClick={handleResend}
            disabled={isResending || cooldown.isRunning}
          >
            {isResending
              ? 'Envoi en cours…'
              : cooldown.isRunning
                ? `Renvoyer un mail (${cooldown.secondsLeft} s)`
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

        <Link to={PATHS.login} className="bouton bouton--contour bouton--large">
          J'ai confirmé, me connecter
        </Link>
      </section>
    </VerificationShell>
  );
}

function VerificationShell({ title, children }: { title: string; children: ReactNode }) {
  return (
    <main className="contenu-page">
      <PageHeader eyebrow="Le dernier refuge" title={title} />
      <div className="contenu verification">{children}</div>
    </main>
  );
}
