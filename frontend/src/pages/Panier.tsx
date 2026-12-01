import { useState } from 'react'
import { Link } from 'react-router-dom'
import Quantite from '../components/Quantite.tsx'
import '../styles/panier.css'

const articlesDepart = [
  { id: 1, nom: 'Produit 1', quantite: 1 },
  { id: 2, nom: 'Produit 2', quantite: 1 },
]

export default function Panier() {
  const [articles, setArticles] = useState(articlesDepart)

  const changerQuantite = (id: number, quantite: number) =>
    setArticles(articles.map((a) => (a.id === id ? { ...a, quantite } : a)))

  const retirer = (id: number) => setArticles(articles.filter((a) => a.id !== id))

  return (
    <main className="contenu-page">
      <div className="entete-page">
        <h1 className="titre-page">Panier</h1>
      </div>

      <div className="contenu panier">
        <section className="carte panier__articles" aria-labelledby="t-articles">
          <h2 id="t-articles" className="titre-carte">Articles</h2>
          <hr className="separateur" />

          {articles.length === 0 && <p className="panier__vide">Ton panier est vide.</p>}

          <ul className="panier__liste">
            {articles.map((a) => (
              <li key={a.id} className="panier__article">
                <div className="image-vide panier__miniature" aria-hidden="true" />
                <div className="panier__infos">
                  <p className="panier__nom">{a.nom}</p>
                  <div className="panier__ligne">
                    <Quantite valeur={a.quantite} onChange={(q) => changerQuantite(a.id, q)} />
                    <span className="panier__prix">Prix $</span>
                  </div>
                  <button type="button" className="panier__retirer" onClick={() => retirer(a.id)}>
                    Retirer du panier
                  </button>
                </div>
              </li>
            ))}
          </ul>
        </section>

        <aside className="carte panier__recap" aria-labelledby="t-recap">
          <h2 id="t-recap" className="titre-carte">Récapitulatif</h2>
          <hr className="separateur" />

          <dl className="panier__lignes">
            <div><dt>Sous-total</dt><dd>91,93 $</dd></div>
            <div><dt>Ajout en plus ?</dt><dd>—</dd></div>
          </dl>

          <div className="panier__total">
            <p className="panier__total-ligne">
              <span>Total</span>
              <span>145,80 $</span>
            </p>
            <label htmlFor="promo" className="panier__promo-label">Code Promo</label>
            <input id="promo" className="panier__promo" type="text" placeholder="..." />
            <button type="button" className="panier__appliquer">Appliquer</button>
          </div>

          <button type="button" className="bouton bouton--plein bouton--large">Passer la commande</button>
        </aside>

        <Link to="/produits" className="bouton bouton--pointille panier__retour">Retour à la boutique</Link>
      </div>
    </main>
  )
}
