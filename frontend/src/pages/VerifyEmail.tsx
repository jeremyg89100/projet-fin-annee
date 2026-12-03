
import { useEffect, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { verify2FA } from "../services/authService";

export default function VerifyEmail() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get("token");

  const [loading, setLoading] = useState(Boolean(token));
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState<string | null>(
    token ? null : "Le lien de vérification est invalide."
  );

  const requestStarted = useRef(false);

  useEffect(() => {
    if (!token || requestStarted.current) return;

    requestStarted.current = true;

    const verify = async () => {
      try {
        await verify2FA({ token });
        setSuccess(true);
      } catch (err: unknown) {
        setError(
          err instanceof Error
            ? err.message
            : "Le lien est invalide ou expiré."
        );
      } finally {
        setLoading(false);
      }
    };

    void verify();
  }, [token]);

  return (
    <main className="contenu-page">
      <div className="entete-page">
        <p className="surtitre">Le dernier refuge</p>
        <h1 className="titre-page">Vérification du compte</h1>
      </div>

      <div className="contenu verification">
        <section className="carte rivete verification__carte">
          <span className="rivets" aria-hidden="true" />

          {loading && (
            <p>Vérification de ton adresse email...</p>
          )}

          {success && (
            <>
              <h2>Adresse email confirmée !</h2>
              <p>
                Ton compte est maintenant activé.
                Tu peux te connecter.
              </p>
              <Link to="/connexion" className="bouton bouton--plein bouton--large">
                Se connecter
              </Link>
            </>
          )}

          {error && (
            <>
              <h2>Échec de la vérification</h2>
              <p role="alert">{error}</p>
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
