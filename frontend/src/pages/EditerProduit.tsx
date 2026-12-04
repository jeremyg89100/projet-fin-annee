import { useEffect, useState, type FormEvent } from 'react'
import { useNavigate, useParams } from 'react-router-dom'

import { getCurrentUser } from '../services/authService'
import type { CurrentUserResponse } from '../types/auth.types'

import {getProductById,updateProduct,} from '../services/productService'

import '../styles/editer-produit.css'

export default function EditerProduit() {
  const { productId } = useParams()
  const navigate = useNavigate()

  const [nom, setNom] = useState('')
  const [prix, setPrix] = useState('')
  const [quantite, setQuantite] = useState('')
  const [description, setDescription] = useState('')
  const [imageUrl, setImageUrl] = useState('')

  const [loading, setLoading] = useState(true)
  const [sauvegarde, setSauvegarde] = useState(false)
  const [erreur, setErreur] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false

    async function chargerProduit() {
      if (!productId) {
        setErreur('Identifiant du produit manquant.')
        setLoading(false)
        return
      }

      try {
        const utilisateur =
          await getCurrentUser<CurrentUserResponse>()

        const autorise =
          utilisateur.user.role === 'ADMIN' ||
          utilisateur.user.role === 'EDITOR'

        if (!autorise) {
          navigate('/produits', { replace: true })
          return
        }

        const produit = await getProductById(productId)

        if (cancelled) return

        setNom(produit.name)
        setPrix(String(produit.currentPrice))
        setQuantite(String(produit.stockQuantity))
        setDescription(produit.description ?? '')
        setImageUrl(produit.imageUrl ?? '')
      } catch (error) {
        if (!cancelled) {
          setErreur(
            error instanceof Error
              ? error.message
              : 'Impossible de charger le produit.'
          )
        }
      } finally {
        if (!cancelled) setLoading(false)
      }
    }

    void chargerProduit()

    return () => {
      cancelled = true
    }
  }, [productId, navigate])

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setErreur(null)

    const prixNombre = Number(prix)
    const quantiteNombre = Number(quantite)

    if (!nom.trim()) {
      setErreur('Le nom du produit est obligatoire.')
      return
    }

    if (!Number.isFinite(prixNombre) || prixNombre < 0) {
      setErreur('Le prix doit être un nombre positif.')
      return
    }

    if (
      !Number.isInteger(quantiteNombre) ||
      quantiteNombre < 0
    ) {
      setErreur('La quantité doit être un entier positif.')
      return
    }

    if (!productId) return

    setSauvegarde(true)

    try {
      await updateProduct(productId, {
        name: nom.trim(),
        currentPrice: prixNombre,
        stockQuantity: quantiteNombre,
        description: description.trim() || null,
        imageUrl: imageUrl.trim() || null,
      })

      navigate(`/produit/${productId}`)
    } catch (error) {
      setErreur(
        error instanceof Error
          ? error.message
          : 'Une erreur est survenue pendant la sauvegarde.'
      )
    } finally {
      setSauvegarde(false)
    }
  }

  if (loading) {
    return <main className="contenu-page">Chargement du produit...</main>
  }

  if (erreur && !nom) {
    return (
      <main className="contenu-page">
        <p role="alert">{erreur}</p>
        <button type="button" onClick={() => navigate('/produits')}>
          Retour aux produits
        </button>
      </main>
    )
  }

  return (
  <main className="contenu-page">
    <div className="entete-page">
      <h1 className="titre-page">Éditer un produit</h1>
    </div>

    <section className="contenu editer-produit">
      <form onSubmit={handleSubmit}>

        <div className="editer-produit__champ">
          <label htmlFor="nom">Nom</label>
          <input
            id="nom"
            type="text"
            value={nom}
            onChange={(e) => setNom(e.target.value)}
            required
          />
        </div>

        <div className="editer-produit__ligne">
          <div className="editer-produit__champ">
            <label htmlFor="quantite">Quantité</label>
            <input
              id="quantite"
              type="number"
              min="0"
              step="1"
              value={quantite}
              onChange={(e) => setQuantite(e.target.value)}
              required
            />
          </div>

          <div className="editer-produit__champ">
            <label htmlFor="prix">Prix</label>
            <input
              id="prix"
              type="number"
              min="0"
              step="0.01"
              value={prix}
              onChange={(e) => setPrix(e.target.value)}
              required
            />
          </div>
        </div>

        <div className="editer-produit__champ">
          <label htmlFor="description">Description</label>
          <textarea
            id="description"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            rows={3}
            placeholder="Ajouter une description..."
          />
        </div>

        <div className="editer-produit__champ">
          <label>Image</label>

          {imageUrl ? (
            <img
              className="editer-produit__image"
              src={imageUrl}
              alt={`Photo de ${nom}`}
            />
          ) : (
            <div className="editer-produit__image-placeholder">
              Photo actuelle du produit
            </div>
          )}

        </div>

        {erreur && (
          <p className="editer-produit__erreur" role="alert">
            {erreur}
          </p>
        )}

        <div className="editer-produit__actions">
          <button
            type="button"
            onClick={() => navigate('/produits')}
            disabled={sauvegarde}
          >
            Annuler
          </button>

          <button type="submit" disabled={sauvegarde}>
            {sauvegarde ? 'Sauvegarde...' : 'Sauvegarder'}
          </button>
        </div>

      </form>
    </section>
  </main>
    )
}