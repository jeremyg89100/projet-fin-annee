import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  demanderReinitialisation,
  getMe,
  logout,
  NonConnecteError,
  type Profil,
} from '../services/compteService';
import '../styles/mon-compte.css';

export default function MonCompte() {
  const navigate = useNavigate();

  const [profil, setProfil] = useState<Profil | null>(null);
  const [chargement, setChargement] = useState(true);
  const [erreurChargement, setErreurChargement] = useState<string | null>(null);

  const [envoiMail, setEnvoiMail] = useState(false);
  const [messageMail, setMessageMail] = useState<string | null>(null);
  const [erreurMail, setErreurMail] = useState<string | null>(null);

  const [deconnexionEnCours, setDeconnexionEnCours] = useState(false);
  const [erreurDeconnexion, setErreurDeconnexion] = useState<string | null>(null);

  useEffect(() => {
    let annule = false;

    getMe()
      .then((utilisateur) => {
        if (!annule) setProfil(utilisateur);
      })
      .catch((error) => {
        if (annule) return;
        if (error instanceof NonConnecteError) {
          navigate('/connexion', { replace: true });
          return;
        }
        setErreurChargement(error instanceof Error ? error.message : 'Erreur réseau, réessaie plus tard.');
      })
      .finally(() => {
        if (!annule) setChargement(false);
      });

    return () => {
      annule = true;
    };
  }, [navigate]);

  const envoyerLienMotDePasse = async () => {
    if (!profil || envoiMail) return;
    setEnvoiMail(true);
    setMessageMail(null);
    setErreurMail(null);

    try {
      await demanderReinitialisation(profil.email);
      setMessageMail(`Un lien pour changer ton mot de passe a été envoyé à ${profil.email}.`);
    } catch (error) {
      setErreurMail(error instanceof Error ? error.message : 'Erreur réseau, réessaie plus tard.');
    } finally {
      setEnvoiMail(false);
    }
  };

  const seDeconnecter = async () => {
    if (deconnexionEnCours) return;
    setDeconnexionEnCours(true);
    setErreurDeconnexion(null);

    try {
      await logout();
      navigate('/connexion');
    } catch (error) {
      setErreurDeconnexion(error instanceof Error ? error.message : 'Erreur réseau, réessaie plus tard.');
      setDeconnexionEnCours(false);
    }
  };

  if (chargement || erreurChargement || !profil) {
    return (
      <main className="contenu-page">
        <div className="entete-page">
          <p className="surtitre">Le dernier refuge</p>
          <h1 className="titre-page">Mon compte</h1>
        </div>
        <div className="contenu compte">
          {erreurChargement ? (
            <p className="compte__erreur compte__erreur--serveur" role="alert">{erreurChargement}</p>
          ) : (
            <p className="compte__texte compte__etat" role="status">Chargement de ton compte…</p>
          )}
        </div>
      </main>
    );
  }

  const initiales = `${profil.prenom.charAt(0)}${profil.nom.charAt(0)}`.toUpperCase() || '?';

  return (
    <main className="contenu-page">
      <div className="entete-page compte__entete">
        <div className="compte__avatar" aria-hidden="true">{initiales}</div>
        <div>
          <p className="surtitre">Le dernier refuge</p>
          <h1 className="titre-page">Mon compte</h1>
          <p className="compte__bienvenue">
            Bienvenue, {profil.prenom} {profil.nom}
          </p>
        </div>
      </div>

      <div className="contenu compte">
        <section className="carte rivete compte__carte" aria-labelledby="t-infos">
          <span className="rivets" aria-hidden="true" />
          <h2 id="t-infos" className="titre-carte">Mes informations</h2>
          <hr className="separateur" />

          <dl className="compte__infos">
            <div>
              <dt>Nom</dt>
              <dd>{profil.nom || '—'}</dd>
            </div>
            <div>
              <dt>Prénom</dt>
              <dd>{profil.prenom || '—'}</dd>
            </div>
            <div>
              <dt>Adresse email</dt>
              <dd>{profil.email || '—'}</dd>
            </div>
          </dl>
        </section>

        <section className="carte rivete compte__carte" aria-labelledby="t-securite">
          <span className="rivets" aria-hidden="true" />
          <h2 id="t-securite" className="titre-carte">Sécurité</h2>
          <hr className="separateur" />

          <p className="compte__texte">
            Pour changer ton mot de passe, on t'envoie un lien de réinitialisation sur ton adresse email.
          </p>

          {erreurMail && (
            <p className="compte__erreur compte__erreur--serveur" role="alert">
              {erreurMail}
            </p>
          )}
          {messageMail && (
            <p className="compte__succes" role="status">
              {messageMail}
            </p>
          )}

          <button
            type="button"
            className="bouton bouton--plein bouton--large"
            onClick={envoyerLienMotDePasse}
            disabled={envoiMail}
          >
            {envoiMail ? 'Envoi en cours…' : 'Changer mon mot de passe'}
          </button>
        </section>

        <section className="carte compte__carte compte__commandes" aria-labelledby="t-commandes">
          <h2 id="t-commandes" className="titre-carte">Mes commandes</h2>
          <p className="compte__texte">Retrouve le suivi de tes commandes passées dans la boutique de la colonie.</p>
          <div className="compte__actions">
            <Link to="/panier" className="bouton bouton--contour">Mon panier</Link>
            <Link to="/produits" className="bouton bouton--pointille">Aller à la boutique</Link>
          </div>
        </section>

        <section className="compte__zone-danger" aria-label="Gestion du compte">
          {erreurDeconnexion && (
            <p className="compte__erreur compte__erreur--serveur" role="alert">
              {erreurDeconnexion}
            </p>
          )}
          <button type="button" className="bouton bouton--contour" onClick={seDeconnecter} disabled={deconnexionEnCours}>
            {deconnexionEnCours ? 'Déconnexion…' : 'Se déconnecter'}
          </button>
        </section>
      </div>
    </main>
  );
}