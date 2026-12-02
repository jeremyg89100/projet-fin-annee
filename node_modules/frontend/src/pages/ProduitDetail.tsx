import { useState } from 'react'
import Quantite from '../components/Quantite.tsx'
import '../styles/produit-detail.css'

export default function ProduitDetail() {
  const [quantite, setQuantite] = useState(1)

  return (
    <main className="contenu-page">
      <div className="entete-page">
        <p className="surtitre">Le dernier refuge</p>
        <h1 className="titre-page">Moto de Marc</h1>
      </div>

      <div className="contenu produit-detail">
        <section className="panneau rivete produit-detail__visuel">
          <span className="rivets" aria-hidden="true" />
          <div className="image-vide produit-detail__image">Image du produit</div>
        </section>

        <section className="carte produit-detail__details" aria-labelledby="t-details">
          <h2 id="t-details" className="titre-carte">Détails</h2>
          <hr className="separateur" />

          <div className="produit-detail__ligne">
            <span className="produit-detail__prix">Prix $</span>
            <span className="produit-detail__stock">Stock : 93</span>
          </div>

          <p className="produit-detail__description">
            Ceci est la description du futur produit que l'on voudra vendre sur le site.
          </p>

          <hr className="separateur" />

          <p className="produit-detail__proprietes">Propriétés du produit (poids…)</p>

          <hr className="separateur" />

          <div className="produit-detail__ligne">
            <span className="produit-detail__label">Quantité</span>
            <Quantite valeur={quantite} onChange={setQuantite} />
          </div>

          <button type="button" className="bouton bouton--plein bouton--large">Ajouter au panier</button>
        </section>
      </div>
    </main>
  )
}
