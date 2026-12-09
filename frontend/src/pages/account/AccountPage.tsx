import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { getAccountProfile } from "../../api/accountApi";
import { LogoutButton } from "../../components/ui/LogoutButton";
import { PageHeader } from "../../components/ui/PageHeader";
import { useAsyncData } from "../../hooks/useAsyncData";
import { useUnauthorizedRedirect } from "../../hooks/useUnauthorizedRedirect";
import { PATHS } from "../../routes/paths";
import type { AccountProfile } from "../../types/account";
import type { PendingAuthState } from "../../types/auth";
import { EmailForm } from "./EmailForm";
import { PasswordForm } from "./PasswordForm";
import { TwoFactorToggle } from "./TwoFactorToggle";
import { DeleteAccountButton } from "./DeleteAccountButton";
import "../../styles/pages/account.css";

export function AccountPage() {
  const navigate = useNavigate();
  const redirectIfUnauthorized = useUnauthorizedRedirect();
  const [mustReconnect, setMustReconnect] = useState(false);
  const {
    data: profile,
    error,
    isLoading,
    setData: setProfile,
  } = useAsyncData(async () => {
    try {
      return await getAccountProfile();
    } catch (loadError) {
      redirectIfUnauthorized(loadError);
      throw loadError;
    }
  }, []);

  useEffect(() => {
    if (profile && !profile.isEmailVerified) {
      const state: PendingAuthState = { email: profile.email };
      navigate(PATHS.emailVerification, { replace: true, state });
    }
  }, [profile, navigate]);

  const updateProfile = (changes: Partial<AccountProfile>) =>
    setProfile((current) => (current ? { ...current, ...changes } : current));

  if (isLoading || !profile) {
    return (
      <main className="contenu-page">
        <PageHeader eyebrow="Le dernier refuge" title="Mon compte" />
        <div className="contenu compte">
          {error ? (
            <p className="compte__erreur compte__erreur--serveur" role="alert">
              {error}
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

  const initials =
    `${profile.firstName.charAt(0)}${profile.lastName.charAt(0)}`.toUpperCase() ||
    "?";

  return (
    <main className="contenu-page">
      <div className="entete-page compte__entete">
        <div className="compte__avatar" aria-hidden="true">
          {initials}
        </div>
        <div>
          <p className="surtitre">Le dernier refuge</p>
          <h1 className="titre-page">Mon compte</h1>
          <p className="compte__bienvenue">
            Bienvenue, {profile.firstName} {profile.lastName}
          </p>
        </div>
      </div>

      <div className="contenu compte">
        <section
          className="carte rivete compte__carte"
          aria-labelledby="account-info-title"
        >
          <span className="rivets" aria-hidden="true" />
          <h2 id="account-info-title" className="titre-carte">
            Mes informations
          </h2>
          <hr className="separateur" />

          <dl className="compte__infos">
            <div>
              <dt>Nom</dt>
              <dd>{profile.lastName || "—"}</dd>
            </div>
            <div>
              <dt>Prénom</dt>
              <dd>{profile.firstName || "—"}</dd>
            </div>
          </dl>

          <EmailForm
            currentEmail={profile.email}
            onEmailChanged={(email) => updateProfile({ email })}
          />
        </section>

        <section
          className="carte rivete compte__carte"
          aria-labelledby="account-security-title"
        >
          <span className="rivets" aria-hidden="true" />
          <h2 id="account-security-title" className="titre-carte">
            Sécurité
          </h2>
          <hr className="separateur" />

          <PasswordForm onPasswordChanged={() => setMustReconnect(true)} />

          <TwoFactorToggle
            isEnabled={profile.isTwoFactorEnabled}
            onChange={(isTwoFactorEnabled) =>
              updateProfile({ isTwoFactorEnabled })
            }
          />
        </section>

        <section
          className="carte compte__carte compte__commandes"
          aria-labelledby="account-orders-title"
        >
          <h2 id="account-orders-title" className="titre-carte">
            Mes commandes
          </h2>
          <p className="compte__texte">
            Retrouve le suivi de tes commandes passées dans la boutique de la
            colonie.
          </p>
          <div className="compte__actions">
            <Link to={PATHS.orders} className="bouton bouton--plein">
              Voir mes commandes
            </Link>
            <Link to={PATHS.cart} className="bouton bouton--contour">
              Mon panier
            </Link>
            <Link to={PATHS.products} className="bouton bouton--pointille">
              Aller à la boutique
            </Link>
          </div>
        </section>

        <section className="compte__zone-danger" aria-label="Gestion du compte">
          <LogoutButton />
          <DeleteAccountButton />
        </section>
      </div>
      {mustReconnect && (
      <div className="compte__modal-overlay">
        <section
          className="compte__modal rivete"
          role="dialog"
          aria-modal="true"
          aria-labelledby="password-modal-title"
          aria-describedby="password-modal-description"
        >
          <span className="rivets" aria-hidden="true" />

          <p className="surtitre">SÉCURITÉ DU COMPTE</p>

          <h2 id="password-modal-title" className="titre-carte">
            Mot de passe modifié !
          </h2>

          <hr className="separateur" />

          <p id="password-modal-description" className="compte__texte">
            Ton mot de passe a bien été modifié.
          </p>

          <p className="compte__texte">
            Pour protéger ton compte, toutes tes sessions ont été révoquées.
            Tu dois maintenant te reconnecter avec ton nouveau mot de passe.
          </p>

          <LogoutButton className="bouton bouton--plein bouton--large compte__modal-action" />
        </section>
      </div>
    )}
    </main>
  );
}
