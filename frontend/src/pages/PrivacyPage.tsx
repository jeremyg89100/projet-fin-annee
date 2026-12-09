import { Link } from "react-router-dom";
import { PageHeader } from "../components/ui/PageHeader";
import { PATHS } from "../routes/paths";
import "../styles/pages/privacy.css";

export function PrivacyPage() {
  return (
    <main className="contenu-page">
      <PageHeader
        eyebrow="Le dernier refuge"
        title="Politique de confidentialité"
        subtitle="Dernière mise à jour : 9 décembre 2026"
      />

      <div className="contenu confidentialite">
        <article className="carte rivete confidentialite__texte">
          <span className="rivets" aria-hidden="true" />

          <section className="confidentialite__section">
            <h2>1. Données collectées</h2>
            <p>
              Lors de ton utilisation de la plateforme{" "}
              <strong>La Colonie</strong>, nous collectons uniquement les
              données strictement nécessaires au fonctionnement du service :
            </p>
            <ul className="confidentialite__liste">
              <li>
                <strong>Compte et identité :</strong> prénom, nom, adresse
                e-mail, mot de passe chiffré (hachage Argon2), rôle attribué et
                paramètres de double authentification (A2F).
              </li>
              <li>
                <strong>Commandes et facturation :</strong> produits commandés,
                montants, codes promotionnels utilisés, factures PDF générées et
                références de transaction Stripe. Aucune donnée de carte
                bancaire n&apos;est stockée sur nos serveurs.
              </li>
              <li>
                <strong>Échanges et participation :</strong> messages transmis
                via le formulaire de contact, participations aux votes
                communautaires et échanges sur le chat interne (réservé aux
                éditeurs et administrateurs).
              </li>
            </ul>
          </section>

          <section className="confidentialite__section">
            <h2>2. Utilisation des données</h2>
            <p>Tes données personnelles sont traitées exclusivement pour :</p>
            <ul className="confidentialite__liste">
              <li>
                créer, sécuriser et gérer ton compte utilisateur (vérification
                de l&apos;adresse e-mail, authentification à deux facteurs,
                réinitialisation du mot de passe) ;
              </li>
              <li>
                traiter tes commandes, suivre leur statut et mettre à
                disposition tes factures téléchargeables ;
              </li>
              <li>
                assurer le bon fonctionnement des espaces communautaires (agenda
                de la colonie, votes, suivi des demandes de support) ;
              </li>
              <li>
                prévenir les abus et garantir la sécurité technique de la
                plateforme.
              </li>
            </ul>
            <p>
              Tes données ne sont jamais revendues ni cédées à des tiers à des
              fins publicitaires ou commerciales.
            </p>
          </section>

          <section className="confidentialite__section">
            <h2>3. Durée de conservation</h2>
            <p>
              Les données liées à ton compte sont conservées pendant toute la
              durée d&apos;activité de celui-ci. Si tu demandes la suppression
              de ton compte depuis ton espace personnel, l&apos;accès est
              immédiatement révoqué et ton adresse e-mail est anonymisée afin de
              ne plus permettre ton identification directe.
            </p>
            <p>
              Les informations nécessaires à la gestion comptable et à la preuve
              des transactions (commandes et factures) peuvent être archivées
              conformément aux obligations légales en vigueur. Les journaux
              techniques sont purgés régulièrement.
            </p>
          </section>

          <section className="confidentialite__section">
            <h2>4. Cookies et stockage local</h2>
            <p>
              La Colonie n&apos;utilise aucun cookie publicitaire ni traceur
              marketing tiers. Le site s&apos;appuie uniquement sur le stockage
              local de ton navigateur :
            </p>
            <ul className="confidentialite__liste">
              <li>
                <strong>Stockage de session / localStorage :</strong> maintien
                sécurisé de ta connexion après authentification.
              </li>
              <li>
                <strong>IndexedDB :</strong> conservation locale de ton panier
                avant la validation du paiement.
              </li>
            </ul>
            <p>
              Ces mécanismes techniques sont strictement indispensables au bon
              fonctionnement de la boutique et ne nécessitent pas de traçage
              externe.
            </p>
          </section>

          <section className="confidentialite__section">
            <h2>5. Tes droits</h2>
            <p>
              Conformément au Règlement Général sur la Protection des Données
              (RGPD), tu disposes d&apos;un droit d&apos;accès, de
              rectification, de limitation, de portabilité et d&apos;effacement
              de tes données personnelles.
            </p>
            <p>
              Tu peux à tout moment mettre à jour ton adresse e-mail, changer
              ton mot de passe, activer la double authentification ou supprimer
              ton compte directement depuis la page{" "}
              <Link to={PATHS.account}>Mon compte</Link>.
            </p>
          </section>

          <section className="confidentialite__section">
            <h2>6. Contact</h2>
            <p>
              Pour toute question relative à cette politique de confidentialité
              ou pour exercer tes droits sur tes données personnelles, tu peux
              contacter l&apos;administration de la colonie via la page{" "}
              <Link to={PATHS.contact}>Nous contacter</Link>.
            </p>
          </section>
        </article>
      </div>
    </main>
  );
}
