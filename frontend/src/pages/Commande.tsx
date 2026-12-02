
import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import '../styles/commande.css';
import commandesTest from '../test/commandes.json';

type ProduitCommande = {
  id: number | string;
  nom: string;
  quantite: number;
  prix: number;
};

type CommandeData = {
  id: number;
  produits: ProduitCommande[];
  total: number;
  moyenPaiement: string;
  codePromo?: string | null;
  client: {
    prenom: string;
    nom: string;
  };
  createdAt: string;
};

export default function Commande() {
  const { id } = useParams<{ id: string }>();

  const [commande, setCommande] = useState<CommandeData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  
  
  useEffect(() => {
    if (!id) return;

    const controller = new AbortController();

    async function chargerCommande() {
      try {
        // Simulation d'une récupération depuis le backend
        await new Promise((resolve) => setTimeout(resolve, 300));

        if (controller.signal.aborted) return;

        const data = commandesTest.find(
          (commande: CommandeData) => commande.id === Number(id)
        );

        if (!data) {
          throw new Error('Commande introuvable.');
        }

        setCommande(data);
        setError('');
        setLoading(false);

      } catch (err) {
        if (err instanceof Error && err.name === 'AbortError') return;

        if (!controller.signal.aborted) {
          setError(
            err instanceof Error
              ? err.message
              : 'Une erreur est survenue.'
          );
          setLoading(false);
        }
      }
    }

    chargerCommande();

    return () => controller.abort();
  }, [id]);



  const formaterPrix = (prix: number) =>
    new Intl.NumberFormat('fr-FR', {
      style: 'currency',
      currency: 'EUR',
    }).format(prix);

  const formaterDate = (date: string) =>
    new Intl.DateTimeFormat('fr-FR', {
      dateStyle: 'long',
      timeStyle: 'short',
    }).format(new Date(date));

  if (loading) {
    return (
      <main className="commande-page">
        <p className="commande-message">Chargement de la commande...</p>
      </main>
    );
  }

  if (error || !commande) {
    return (
      <main className="commande-page">
        <p className="commande-message commande-error">
          {error || 'Commande introuvable.'}
        </p>
      </main>
    );
  }

  return (
    <main className="commande-page">
      <div className="commande-shell">

        <h1 className="commande-title">
          Commande #{commande.id}
        </h1>

        <section className="commande-card">

          <div className="commande-products">
            {commande.produits.map((produit) => (
              <article
                className="commande-product"
                key={produit.id}
              >
                <h2>{produit.nom}</h2>

                <div className="commande-product-details">
                  <p>
                    <span>Quantité :</span>
                    <strong>{produit.quantite}</strong>
                  </p>

                  <p>
                    <span>Prix :</span>
                    <strong>{formaterPrix(produit.prix)}</strong>
                  </p>
                </div>
              </article>
            ))}
          </div>

          <section className="commande-promo">
            <h2>Code de promo utilisé</h2>
            <p>{commande.codePromo || 'Aucun code promo'}</p>
          </section>

          <section className="commande-payment">
            <h2>Moyen de paiement utilisé</h2>
            <span>{commande.moyenPaiement}</span>
          </section>

          <div className="commande-total">
            <strong>Total</strong>
            <strong>{formaterPrix(commande.total)}</strong>
          </div>

          <div className="commande-meta">
            <p>
              <span>Client :</span>
              <strong>
                {commande.client.prenom} {commande.client.nom}
              </strong>
            </p>

            <p>
              <span>Commandé le :</span>
              <strong>{formaterDate(commande.createdAt)}</strong>
            </p>
          </div>

        </section>
      </div>
    </main>
  );
}
