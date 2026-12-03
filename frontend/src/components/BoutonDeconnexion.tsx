import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { logout } from '../services/compteService';
import '../styles/bouton-deconnexion.css';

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
      await logout();
      sessionStorage.removeItem('pendingEmail');
      onDeconnecte?.();
      navigate('/connexion', { replace: true });
    } catch (error) {
      setErreur(error instanceof Error ? error.message : 'Erreur réseau, réessaie plus tard.');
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