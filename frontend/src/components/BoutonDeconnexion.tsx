import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { authHeaders, clearToken } from '../services/session';
import '../styles/bouton-deconnexion.css';

const LOGOUT_URL = `${import.meta.env.VITE_API_URL ?? ''}/api/v1/auth/logout`;

type Props = {
  className?: string;
  onDeconnecte?: () => void;
};

export default function BoutonDeconnexion({ className = 'bouton bouton--contour', onDeconnecte }: Props) {
  const navigate = useNavigate();
  const [enCours, setEnCours] = useState(false);
  const [erreur, setErreur] = useState<string | null>(null);

  const seDeconnecter = async () => {
    if (enCours) return;
    setEnCours(true);
    setErreur(null);

    try {
      const res = await fetch(LOGOUT_URL, {
        method: 'POST',
        headers: authHeaders(),
      });

      if (!res.ok && res.status !== 401) {
        throw new Error(`La déconnexion a échoué (erreur ${res.status}).`);
      }

      clearToken();
      onDeconnecte?.();
      navigate('/connexion', { replace: true });
    } catch (error) {
      setErreur(
        error instanceof TypeError
          ? 'Impossible de joindre le serveur, réessaie plus tard.'
          : error instanceof Error
            ? error.message
            : 'Erreur réseau, réessaie plus tard.',
      );
      setEnCours(false);
    }
  };

  return (
    <>
      <button type="button" className={className} onClick={seDeconnecter} disabled={enCours} aria-busy={enCours}>
        {enCours ? 'Déconnexion…' : 'Se déconnecter'}
      </button>
      {erreur && (
        <p className="deconnexion__erreur" role="alert">
          {erreur}
        </p>
      )}
    </>
  );
}