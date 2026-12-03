import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useSearchParams } from 'react-router-dom';
import { resendVerificationEmail, resendVerificationLink, verify2FA } from '../services/authService';
import '../styles/verification-email.css';

const RESEND_COOLDOWN_S = 30;

type EtatLien = 'aucun' | 'en-cours' | 'valide' | 'erreur';
type EtatNavigation = { email?: string; userId?: string } | null;

function messageErreur(error: unknown): string {
  return error instanceof Error ? error.message : 'Erreur réseau, réessaie plus tard.';
}

export default function VerificationEmail() {
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token');
  const etat = location.state as EtatNavigation;
  const email = etat?.email ?? '';
  const userId = etat?.userId ?? '';

  const [etatLien, setEtatLien] = useState<EtatLien>(token ? 'en-cours' : 'aucun');
  const [erreurLien, setErreurLien] = useState<string | null>(null);
  const lienDejaEnvoye = useRef(false);

  const [isResending, setIsResending] = useState(false);
  const [resendMessage, setResendMessage] = useState<string | null>(null);
  const [resendError, setResendError] = useState<string | null>(null);
  const [cooldown, setCooldown] = useState(0);

  useEffect(() => {
    if (!token || lienDejaEnvoye.current) return;
    lienDejaEnvoye.current = true;

    verify2FA({ token })
      .then(() => setEtatLien('valide'))
      .catch((error) => {
        setErreurLien(
          error instanceof Error && !error.message.startsWith('Erreur serveur')
            ? error.message
            : 'Ce lien de confirmation est invalide ou a expiré.',
        );
        setEtatLien('erreur');
      });
  }, [token]);

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = window.setTimeout(() => setCooldown((s) => s - 1), 1000);
    return () => window.clearTimeout(timer);
  }, [cooldown]);

  const handleResend = async () => {
    if (isResending || cooldown > 0) return;

    setIsResending(true);
    setResendMessage(null);
    setResendError(null);

    try {
      if (userId) {
        await resendVerificationLink({ userId });
      } else {
        await resendVerificationEmail({ email });
      }
      setResendMessage(`Un nouveau mail a été envoyé à ${email}.`);
      setCooldown(RESEND_COOLDOWN_S);
    } catch (error) {
      setResendError(messageErreur(error));
    } finally {
      setIsResending(false);
    }
  };

  if (etatLien !== 'aucun') {
    return (
      <main className="contenu-page">
        <div className="entete-page">
          <p className="surtitre">Le dernier refuge</p>
          <h1 className="titre-page">Vérification</h1>
        </div>
        <div className="contenu verification">
          <section className="carte rivete verification__carte" aria-live="polite">
            <span className="rivets" aria-hidden="true" />

            {etatLien === 'en-cours' && (
              <p className="verification__texte" role="status">Vérification de ton adresse mail…</p>
            )}

            {etatLien === 'valide' && (
              <>
                <h2 className="titre-carte">Adresse mail confirmée</h2>
                <p className="verification__texte">Ton compte est activé, bienvenue dans la colonie.</p>
                <Link to="/connexion" className="bouton bouton--plein bouton--large">
                  Se connecter
                </Link>
              </>
            )}

            {etatLien === 'erreur' && (
              <>
                <h2 className="titre-carte">Confirmation impossible</h2>
                <p className="verification__erreur" role="alert">{erreurLien}</p>
                <Link to="/connexion" className="bouton bouton--contour bouton--large">
                  Retour à la connexion
                </Link>
              </>
            )}
          </section>
        </div>
      </main>
    );
  }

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
            <p className="verification__texte">Aucune inscription en attente de confirmation.</p>
            <Link to="/inscription" className="bouton bouton--plein bouton--large">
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
        <section className="carte rivete verification__carte" aria-labelledby="verification-titre">
          <span className="rivets" aria-hidden="true" />

          <div className="verification__icone" aria-hidden="true">
            <svg width="56" height="56" viewBox="0 0 56 56" fill="none">
              <rect x="6" y="12" width="44" height="32" rx="4" stroke="#daa078" strokeWidth="2.5" />
              <path d="M8 15l20 15 20-15" stroke="#daa078" strokeWidth="2.5" strokeLinejoin="round" />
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
            Clique sur le lien contenu dans ce mail pour activer ton compte. Tu pourras ensuite te connecter.
          </p>

          <hr className="separateur" />

          <div className="verification__renvoi">
            <p className="verification__aide">Tu n'as rien reçu ? Pense à regarder dans tes spams.</p>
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

          <Link to="/connexion" className="bouton bouton--contour bouton--large">
            J'ai confirmé, me connecter
          </Link>
        </section>
      </div>
    </main>
  );
}
