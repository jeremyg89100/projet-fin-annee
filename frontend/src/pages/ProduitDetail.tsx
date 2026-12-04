
import { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import Quantite from '../components/Quantite.tsx'
import { API_BASE_URL } from '../services/apiConfig'
import { authHeaders } from '../services/session'
import '../styles/produit-detail.css'

interface Produit {
  name: string
  currentPrice: string | number
  imageUrl: string | null
  description: string | null
  stockQuantity: number
}

export default function ProduitDetail() {
  const { productId } = useParams()

  const [quantite, setQuantite] = useState(1)
  const [produit, setProduit] = useState<Produit | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [ajoutEnCours, setAjoutEnCours] = useState(false)
  const [message, setMessage] = useState('')

  useEffect(() => {
    async function chargerProduit() {
      try {
        const response = await fetch(`${API_BASE_URL}/products/${productId}`)

        if (!response.ok) {
          throw new Error('Impossible de trouver ce produit.')
        }

        const data: Produit = await response.json()
        setProduit(data)
      } catch (err) {
        setError(
          err instanceof Error ? err.message : 'Une erreur est survenue.'
        )
      } finally {
        setLoading(false)
      }
    }

    if (productId) {
      void chargerProduit()
    }
  }, [productId])

  async function ajouterAuPanier() {
    if (!productId || !produit) return

    setMessage('')
    setError('')

    if (quantite < 1 || !Number.isInteger(quantite)) {
      setError('Choisis une quantité valide.')
      return
    }

    if (quantite > produit.stockQuantity) {
      setError('La quantité demandée dépasse le stock disponible.')
      return
    }

    setAjoutEnCours(true)

    try {
      const response = await fetch(`${API_BASE_URL}/cart/items`, {
        method: 'POST',
        credentials: 'include',
        headers: {
          Accept: 'application/json',
          'Content-Type': 'application/json',
          ...authHeaders(),
        },
        body: JSON.stringify({
          productId,
          quantity: quantite,
        }),
      })

      const data = await response.json().catch(() => ({}))

      if (!response.ok) {
        if (response.status === 401) {
          throw new Error('Tu dois être connecté pour ajouter un produit au panier.')
        }

        throw new Error(
          data.message || 'Impossible d’ajouter ce produit au panier.'
        )
      }

      setMessage('Produit ajouté au panier !')
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Une erreur est survenue.'
      )
    } finally {
      setAjoutEnCours(false)
    }
  }

  if (loading) {
    return <main className="contenu-page">Chargement du produit...</main>
  }

  if (error && !produit) {
    return <main className="contenu-page">{error}</main>
  }

  if (!produit) {
    return <main className="contenu-page">Produit introuvable.</main>
  }

  return (
    <main className="contenu-page">
      <div className="entete-page">
        <p className="surtitre">Le dernier refuge</p>
        <h1 className="titre-page">{produit.name}</h1>
      </div>

      <div className="contenu produit-detail">
        <section className="panneau rivete produit-detail__visuel">
          <span className="rivets" aria-hidden="true" />
          {produit.imageUrl ? (
            <img
              className="produit-detail__image"
              src={produit.imageUrl}
              alt={produit.name}
            />
          ) : (
            <div className="image-vide produit-detail__image">
              Image du produit
            </div>
          )}
        </section>

        <section className="carte produit-detail__details" aria-labelledby="t-details">
          <h2 id="t-details" className="titre-carte">Détails</h2>
          <hr className="separateur" />

          <div className="produit-detail__ligne">
            <span className="produit-detail__prix">
              {Number(produit.currentPrice).toFixed(2)} €
            </span>
            <span className="produit-detail__stock">
              Stock : {produit.stockQuantity}
            </span>
          </div>

          <p className="produit-detail__description">
            {produit.description || 'Aucune description disponible.'}
          </p>

          <hr className="separateur" />

          <p className="produit-detail__proprietes">
            Propriétés du produit
          </p>

          <hr className="separateur" />

          <div className="produit-detail__ligne">
            <span className="produit-detail__label">Quantité</span>
            <Quantite valeur={quantite} onChange={setQuantite} />
          </div>

          {error && <p role="alert">{error}</p>}
          {message && <p role="status">{message}</p>}

          <button
            type="button"
            className="bouton bouton--plein bouton--large"
            onClick={ajouterAuPanier}
            disabled={ajoutEnCours || produit.stockQuantity === 0}
          >
            {ajoutEnCours
              ? 'Ajout en cours...'
              : produit.stockQuantity === 0
                ? 'Rupture de stock'
                : 'Ajouter au panier'}
          </button>
        </section>
      </div>
    </main>
  )
}
