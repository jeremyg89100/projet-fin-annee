
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { getCurrentUser } from '../services/authService'
import type { CurrentUserResponse } from '../types/auth.types'
import CarteProduit from '../components/CarteProduit.tsx'
import Pagination from '../components/Pagination.tsx'
import rouage from '../assets/rouage.svg'

import '../styles/produits.css'

interface Produit {
  productId: string
  nom: string
  prix: string | number
}

interface ProductsResponse {
  data: Produit[]
  page: number
  limit: number
  total: number
  totalPage: number
}

export default function Produits() {
  const navigate = useNavigate()
  const [peutEditer, setPeutEditer] = useState(false)
  const [produits, setProduits] = useState<Produit[]>([])
  const [pageActuelle, setPageActuelle] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const [tri, setTri] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false

    async function chargerProduits() {
      setLoading(true)
      setError(null)

      try {
        const response = await fetch(
          `/api/v1/products?page=${pageActuelle}`
        )

        if (!response.ok) {
          throw new Error('Impossible de charger les produits.')
        }

        const result: ProductsResponse = await response.json()

        if (!cancelled) {
          setProduits(result.data)
          setTotalPages(result.totalPage)
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error
              ? err.message
              : 'Une erreur est survenue.'
          )
        }
      } finally {
        if (!cancelled) {
          setLoading(false)
        }
      }
    }

    void chargerProduits()

    return () => {
      cancelled = true
    }
  }, [pageActuelle])

  useEffect(() => {
    let cancelled = false

    async function verifierPermissions() {
      try {
        const response =
          await getCurrentUser<CurrentUserResponse>()

        if (!cancelled) {
          setPeutEditer(
            response.user.role === 'ADMIN' ||
            response.user.role === 'EDITOR'
          )
        }
      } catch (error) {
        console.error(
          'Impossible de récupérer les permissions :',
          error
        )

        if (!cancelled) {
          setPeutEditer(false)
        }
      }
    }

    void verifierPermissions()

    return () => {
      cancelled = true
    }
  }, [])

  const produitsTries = [...produits].sort((a, b) => {
    switch (tri) {
      case 'prix-asc':
        return Number(a.prix) - Number(b.prix)
      case 'prix-desc':
        return Number(b.prix) - Number(a.prix)
      case 'recent':
        return 0
      default:
        return 0
    }
  })

  return (
    <main className="contenu-page">
      <div className="entete-page">
        <img
          className="rouage-deco"
          src={rouage}
          width={160}
          height={160}
          alt=""
        />
        <h1 className="titre-page">Produits</h1>
      </div>

      <div className="contenu">
        <section className="produits__catalogue">
          <div className="produits__tri">
            <label htmlFor="tri" className="sr-only">
              Trier les produits
            </label>

            <select
              id="tri"
              value={tri}
              onChange={(e) => setTri(e.target.value)}
            >
              <option value="">Trier par :</option>
              <option value="recent">Plus récents</option>
              <option value="prix-asc">Prix croissant</option>
              <option value="prix-desc">Prix décroissant</option>
            </select>
          </div>

          <div className="panneau rivete">
            <span className="rivets" aria-hidden="true" />

            {loading && (
              <p className="produits__message">
                Chargement des produits...
              </p>
            )}

            {error && (
              <p className="produits__erreur" role="alert">
                {error}
              </p>
            )}

            {!loading && !error && produits.length === 0 && (
              <p className="produits__message">
                Aucun produit disponible pour le moment.
              </p>
            )}

            {!loading && !error && produits.length > 0 && (
              <>
                <div className="grille-produits">
                  {produitsTries.map((p) => (
                    <div key={p.productId} className="produit-item">

                      <CarteProduit
                        id={p.productId}
                        nom={p.nom}
                        prix={`${Number(p.prix).toFixed(2)} €`}
                        likes="—"
                      />

                      {peutEditer && (
                        <button
                          type="button"
                          className="produit-item__editer"
                          onClick={() =>
                            navigate(`/produits/${p.productId}/edit`)
                          }
                        >
                          Éditer
                        </button>
                      )}

                    </div>
                  ))}
                </div>

                <Pagination
                  total={totalPages}
                  pageActuelle={pageActuelle}
                  onChange={setPageActuelle}
                />
              </>
            )}

            <div className="produits__bas" />
          </div>
        </section>
      </div>
    </main>
  )
}
