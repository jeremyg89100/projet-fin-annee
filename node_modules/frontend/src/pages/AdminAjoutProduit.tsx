import { useState, type FormEvent } from 'react'
import '../styles/admin-ajout-produit.css'

export default function AdminAjoutProduit() {
  const [fichier, setFichier] = useState<string | null>(null)
  const [enregistre, setEnregistre] = useState(false)

  function sauvegarder(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setEnregistre(true)
  }

  return (
    <main className="contenu-page">
      <div className="entete-page">
        <h1 className="titre-page">Ajouter un produit</h1>
      </div>

      <div className="contenu">
        <form className="carte rivete ajout-produit" onSubmit={sauvegarder}>
          <span className="rivets" aria-hidden="true" />

          <div className="champ champ--clair">
            <label htmlFor="nom">Nom</label>
            <input id="nom" type="text" required />
          </div>

          <div className="ajout-produit__ligne">
            <div className="champ champ--clair">
              <label htmlFor="quantite">Quantité</label>
              <input id="quantite" type="number" min={0} defaultValue={1} required />
            </div>
            <div className="champ champ--clair ajout-produit__prix">
              <label htmlFor="prix">Prix</label>
              <input id="prix" type="number" min={0} step="0.01" required />
              <span aria-hidden="true">€</span>
            </div>
          </div>

          <div className="champ champ--clair">
            <label htmlFor="description">Description</label>
            <textarea id="description" placeholder="Ajouter la description de votre produit..." />
          </div>

          <div className="champ">
            <span className="ajout-produit__label">Image</span>
            <label htmlFor="image" className="ajout-produit__fichier">
              {fichier ?? 'Choisir un fichier…'}
            </label>
            <input
              id="image"
              className="sr-only"
              type="file"
              accept="image/*"
              onChange={(e) => setFichier(e.target.files?.[0]?.name ?? null)}
            />
          </div>

          {enregistre && <p className="ajout-produit__ok" role="status">Produit sauvegardé.</p>}

          <button type="submit" className="bouton bouton--pointille ajout-produit__bouton">Sauvegarder</button>
        </form>
      </div>
    </main>
  )
}
