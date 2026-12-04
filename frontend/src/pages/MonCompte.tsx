import { useEffect, useState, type ChangeEvent, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import BoutonDeconnexion from "../components/BoutonDeconnexion";
import { useCodePrompt } from "../hooks/useCodePrompt";
import {
  changerA2F,
  getDashboard,
  modifierEmail,
  modifierMotDePasse,
  NonConnecteError,
  NonVerifieError,
  type Profil,
} from "../services/compteService";
import "../styles/mon-compte.css";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PASSWORD_MIN_LENGTH = 5;

type MotsDePasse = { actuel: string; nouveau: string; confirmation: string };
type ErreursMotsDePasse = Partial<Record<keyof MotsDePasse, string>>;

const MDP_VIDE: MotsDePasse = { actuel: "", nouveau: "", confirmation: "" };

function validerMotsDePasse(m: MotsDePasse): ErreursMotsDePasse {
  const erreurs: ErreursMotsDePasse = {};
  if (!m.actuel) erreurs.actuel = "Le mot de passe actuel est obligatoire.";
  if (!m.nouveau) erreurs.nouveau = "Le nouveau mot de passe est obligatoire.";
  else if (m.nouveau.length < PASSWORD_MIN_LENGTH)
    erreurs.nouveau = `Le mot de passe doit contenir au moins ${PASSWORD_MIN_LENGTH} caractères.`;
  if (!m.confirmation)
    erreurs.confirmation = "Confirme le nouveau mot de passe.";
  else if (m.confirmation !== m.nouveau)
    erreurs.confirmation = "Les deux mots de passe ne correspondent pas.";
  return erreurs;
}

export default function MonCompte() {
  const navigate = useNavigate();
  const { askCode, codeModal } = useCodePrompt();

  const [profil, setProfil] = useState<Profil | null>(null);
  const [chargement, setChargement] = useState(true);
  const [erreurChargement, setErreurChargement] = useState<string | null>(null);

  const [email, setEmail] = useState("");
  const [erreurEmail, setErreurEmail] = useState<string | null>(null);
  const [envoiEmail, setEnvoiEmail] = useState(false);
  const [messageEmail, setMessageEmail] = useState<string | null>(null);
  const [erreurServeurEmail, setErreurServeurEmail] = useState<string | null>(
    null,
  );

  const [mdp, setMdp] = useState<MotsDePasse>(MDP_VIDE);
  const [erreursMdp, setErreursMdp] = useState<ErreursMotsDePasse>({});
  const [envoiMdp, setEnvoiMdp] = useState(false);
  const [messageMdp, setMessageMdp] = useState<string | null>(null);
  const [erreurServeurMdp, setErreurServeurMdp] = useState<string | null>(null);

  const [envoiA2F, setEnvoiA2F] = useState(false);
  const [messageA2F, setMessageA2F] = useState<string | null>(null);
  const [erreurA2F, setErreurA2F] = useState<string | null>(null);

  useEffect(() => {
    let annule = false;

    getDashboard()
      .then((utilisateur) => {
        if (annule) return;
        setProfil(utilisateur);
        setEmail(utilisateur.email);
      })
      .catch((error) => {
        if (annule) return;
        if (error instanceof NonConnecteError) {
          navigate("/connexion", { replace: true });
          return;
        }
        if (error instanceof NonVerifieError) {
          navigate("/verification", {
            replace: true,
            state: error.email ? { email: error.email } : undefined,
          });
          return;
        }
        setErreurChargement(
          error instanceof Error
            ? error.message
            : "Erreur réseau, réessaie plus tard.",
        );
      })
      .finally(() => {
        if (!annule) setChargement(false);
      });

    return () => {
      annule = true;
    };
  }, [navigate]);

  const changerEmail = (e: ChangeEvent<HTMLInputElement>) => {
    setEmail(e.target.value);
    setErreurEmail(null);
    setErreurServeurEmail(null);
    setMessageEmail(null);
  };

  const enregistrerEmail = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!profil || envoiEmail) return;

    const nouvelEmail = email.trim().toLowerCase();
    if (!nouvelEmail) {
      setErreurEmail("L'adresse mail est obligatoire.");
      return;
    }
    if (!EMAIL_REGEX.test(nouvelEmail)) {
      setErreurEmail("Le format de l'adresse mail n'est pas valide.");
      return;
    }
    if (nouvelEmail === profil.email.toLowerCase()) {
      setErreurEmail("C'est déjà ton adresse mail actuelle.");
      return;
    }

    setEnvoiEmail(true);
    setErreurServeurEmail(null);

    try {
      await modifierEmail(nouvelEmail);
      setProfil({ ...profil, email: nouvelEmail });
      setEmail(nouvelEmail);
      setMessageEmail("L'adresse mail a été modifiée.");
    } catch (error) {
      if (error instanceof NonConnecteError) {
        navigate("/connexion", { replace: true });
        return;
      }
      setErreurServeurEmail(
        error instanceof Error
          ? error.message
          : "Erreur réseau, réessaie plus tard.",
      );
    } finally {
      setEnvoiEmail(false);
    }
  };

  const changerMdp = (e: ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setMdp({ ...mdp, [name]: value });
    setErreursMdp({ ...erreursMdp, [name]: undefined });
    setErreurServeurMdp(null);
    setMessageMdp(null);
  };

  const enregistrerMdp = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (envoiMdp) return;

    const erreurs = validerMotsDePasse(mdp);
    setErreursMdp(erreurs);
    if (Object.keys(erreurs).length > 0) return;

    setEnvoiMdp(true);
    setErreurServeurMdp(null);

    try {
      await modifierMotDePasse(mdp.actuel, mdp.nouveau);
      setMdp(MDP_VIDE);
      setMessageMdp("Le mot de passe a été modifié.");
    } catch (error) {
      if (error instanceof NonConnecteError) {
        navigate("/connexion", { replace: true });
        return;
      }
      setErreurServeurMdp(
        error instanceof Error
          ? error.message
          : "Erreur réseau, réessaie plus tard.",
      );
    } finally {
      setEnvoiMdp(false);
    }
  };

  const basculerA2F = async () => {
    if (!profil || envoiA2F) return;

    const code = await askCode(
      "Saisis le code à 6 chiffres reçu par mail pour modifier l'A2F.",
    );
    if (!code) return;

    setEnvoiA2F(true);
    setMessageA2F(null);
    setErreurA2F(null);

    try {
      const res = await changerA2F(code);
      setProfil({ ...profil, a2fActive: res.is2FA });
      setMessageA2F(res.is2FA ? "L'A2F est activée." : "L'A2F est désactivée.");
    } catch (error) {
      if (error instanceof NonConnecteError) {
        navigate("/connexion", { replace: true });
        return;
      }
      setErreurA2F(
        error instanceof Error
          ? error.message
          : "Erreur réseau, réessaie plus tard.",
      );
    } finally {
      setEnvoiA2F(false);
    }
  };

  const champMdp = (
    nom: keyof MotsDePasse,
    label: string,
    autoComplete: string,
  ) => (
    <div className="champ">
      <label htmlFor={`mdp-${nom}`}>{label}</label>
      <input
        id={`mdp-${nom}`}
        name={nom}
        type="password"
        autoComplete={autoComplete}
        value={mdp[nom]}
        onChange={changerMdp}
        aria-invalid={Boolean(erreursMdp[nom])}
        aria-describedby={erreursMdp[nom] ? `mdp-${nom}-erreur` : undefined}
      />
      {erreursMdp[nom] && (
        <p id={`mdp-${nom}-erreur`} className="compte__erreur">
          {erreursMdp[nom]}
        </p>
      )}
    </div>
  );

  if (chargement || erreurChargement || !profil) {
    return (
      <main className="contenu-page">
        <div className="entete-page">
          <p className="surtitre">Le dernier refuge</p>
          <h1 className="titre-page">Mon compte</h1>
        </div>
        <div className="contenu compte">
          {erreurChargement ? (
            <p className="compte__erreur compte__erreur--serveur" role="alert">
              {erreurChargement}
            </p>
          ) : (
            <p className="compte__texte compte__etat" role="status">
              Chargement de ton compte…
            </p>
          )}
        </div>
      </main>
    );
  }

  const initiales =
    `${profil.prenom.charAt(0)}${profil.nom.charAt(0)}`.toUpperCase() || "?";

  return (
    <main className="contenu-page">
      <div className="entete-page compte__entete">
        <div className="compte__avatar" aria-hidden="true">
          {initiales}
        </div>
        <div>
          <p className="surtitre">Le dernier refuge</p>
          <h1 className="titre-page">Mon compte</h1>
          <p className="compte__bienvenue">
            Bienvenue, {profil.prenom} {profil.nom}
          </p>
        </div>
      </div>

      <div className="contenu compte">
        <section
          className="carte rivete compte__carte"
          aria-labelledby="t-infos"
        >
          <span className="rivets" aria-hidden="true" />
          <h2 id="t-infos" className="titre-carte">
            Mes informations
          </h2>
          <hr className="separateur" />

          <dl className="compte__infos">
            <div>
              <dt>Nom</dt>
              <dd>{profil.nom || "—"}</dd>
            </div>
            <div>
              <dt>Prénom</dt>
              <dd>{profil.prenom || "—"}</dd>
            </div>
          </dl>

          <form
            className="compte__formulaire"
            onSubmit={enregistrerEmail}
            noValidate
            aria-busy={envoiEmail}
          >
            <div className="champ">
              <label htmlFor="compte-email">Adresse Mail</label>
              <input
                id="compte-email"
                name="email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={changerEmail}
                aria-invalid={Boolean(erreurEmail)}
                aria-describedby={
                  erreurEmail ? "compte-email-erreur" : undefined
                }
              />
              {erreurEmail && (
                <p id="compte-email-erreur" className="compte__erreur">
                  {erreurEmail}
                </p>
              )}
            </div>

            {erreurServeurEmail && (
              <p
                className="compte__erreur compte__erreur--serveur"
                role="alert"
              >
                {erreurServeurEmail}
              </p>
            )}
            {messageEmail && (
              <p className="compte__succes" role="status">
                {messageEmail}
              </p>
            )}

            <button
              type="submit"
              className="bouton bouton--contour bouton--large"
              disabled={envoiEmail}
            >
              {envoiEmail ? "Enregistrement…" : "Modifier l'adresse mail"}
            </button>
          </form>
        </section>

        <section
          className="carte rivete compte__carte"
          aria-labelledby="t-securite"
        >
          <span className="rivets" aria-hidden="true" />
          <h2 id="t-securite" className="titre-carte">
            Sécurité
          </h2>
          <hr className="separateur" />

          <form
            className="compte__formulaire"
            onSubmit={enregistrerMdp}
            noValidate
            aria-busy={envoiMdp}
          >
            {champMdp("actuel", "Mot de passe actuel", "current-password")}
            {champMdp("nouveau", "Nouveau mot de passe", "new-password")}
            {champMdp(
              "confirmation",
              "Confirmer le nouveau mot de passe",
              "new-password",
            )}

            {erreurServeurMdp && (
              <p
                className="compte__erreur compte__erreur--serveur"
                role="alert"
              >
                {erreurServeurMdp}
              </p>
            )}
            {messageMdp && (
              <p className="compte__succes" role="status">
                {messageMdp}
              </p>
            )}

            <button
              type="submit"
              className="bouton bouton--plein bouton--large"
              disabled={envoiMdp}
            >
              {envoiMdp ? "Modification…" : "Changer le mot de passe"}
            </button>
          </form>

          <div className="compte__a2f">
            <hr className="separateur" />
            <div className="compte__a2f-ligne">
              <span id="a2f-label" className="compte__a2f-label">
                Authentification à deux facteurs
              </span>
              <button
                type="button"
                role="switch"
                className="interrupteur"
                aria-checked={profil.a2fActive}
                aria-labelledby="a2f-label"
                onClick={basculerA2F}
                disabled={envoiA2F}
              >
                <span className="interrupteur__curseur" aria-hidden="true" />
              </button>
            </div>

            {erreurA2F && (
              <p
                className="compte__erreur compte__erreur--serveur"
                role="alert"
              >
                {erreurA2F}
              </p>
            )}
            {messageA2F && (
              <p className="compte__succes" role="status">
                {messageA2F}
              </p>
            )}
          </div>
        </section>

        <section
          className="carte compte__carte compte__commandes"
          aria-labelledby="t-commandes"
        >
          <h2 id="t-commandes" className="titre-carte">
            Mes commandes
          </h2>
          <p className="compte__texte">
            Retrouve le suivi de tes commandes passées dans la boutique de la
            colonie.
          </p>
          <div className="compte__actions">
            <Link to="/panier" className="bouton bouton--contour">
              Mon panier
            </Link>
            <Link to="/produits" className="bouton bouton--pointille">
              Aller à la boutique
            </Link>
          </div>
        </section>

        <section className="compte__zone-danger" aria-label="Gestion du compte">
          <BoutonDeconnexion />
        </section>
      </div>

      {codeModal}
    </main>
  );
}