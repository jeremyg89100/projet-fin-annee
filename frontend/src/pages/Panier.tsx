
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import Quantite from '../components/Quantite.tsx'
import { API_BASE_URL } from '../services/apiConfig'
import { authHeaders } from '../services/session'
import '../styles/panier.css'

interface ArticlePanier {
  productId: string
  nom: string
  description: string | null
  imageUrl: string | null
  type: string
  prix: string | number
  quantite: number
  stock: number
  isActive: boolean
}

interface TotauxPanier {
  subtotalExclTax?: number
  finalTotalInclTax?: number
  discountAmount?: number
  totalVat?: number
}

interface ReponsePanier {
  cart: {
    items: ArticlePanier[]
  }
}

function formaterPrix(prix: number | string) {
  return `${Number(prix).toFixed(2).replace('.', ',')} €`
}

export default function Panier() {
  const [articles, setArticles] = useState<ArticlePanier[]>([])
  const [totaux, setTotaux] = useState<TotauxPanier | null>(null)
  const [codePromo, setCodePromo] = useState('')
  const [loading, setLoading] = useState(true)
  const [erreur, setErreur] = useState('')
  const [message, setMessage] = useState('')
  const [actionEnCours, setActionEnCours] = useState(false)

  async function chargerTotaux(
    articlesActuels: ArticlePanier[],
    promo = codePromo
  ) {
    if (articlesActuels.length === 0) {
      setTotaux(null)
      return
    }

    const response = await fetch(`${API_BASE_URL}/cart/calculate`, {
      method: 'POST',
      credentials: 'include',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
        ...authHeaders(),
      },
      body: JSON.stringify({
        items: articlesActuels.map((article) => ({
          productId: article.productId,
          quantity: article.quantite,
        })),
        promoCode: promo || undefined,
      }),
    })

    const data = await response.json()

    if (!response.ok) {
      throw new Error(data.error || 'Impossible de calculer le panier.')
    }

    setTotaux(data.cart)
  }

  async function chargerPanier() {
    try {
      setErreur('')

      const response = await fetch(`${API_BASE_URL}/cart/items`, {
        credentials: 'include',
        headers: {
          Accept: 'application/json',
          ...authHeaders(),
        },
      })

      const data: ReponsePanier & { error?: string } =
        await response.json()

      if (!response.ok) {
        throw new Error(data.error || 'Impossible de charger le panier.')
      }

      const articlesRecus = data.cart.items
      setArticles(articlesRecus)
      await chargerTotaux(articlesRecus)
    } catch (err) {
      setErreur(
        err instanceof Error ? err.message : 'Une erreur est survenue.'
      )
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    const timer = setTimeout(() => {
      void chargerPanier()
    }, 0)

    return () => clearTimeout(timer)
  }, [])

  async function changerQuantite(productId: string, quantite: number) {
    if (!Number.isInteger(quantite) || quantite < 1) return

    try {
      setActionEnCours(true)
      setErreur('')
      setMessage('')

      const response = await fetch(
        `${API_BASE_URL}/cart/items/${productId}`,
        {
          method: 'PATCH',
          credentials: 'include',
          headers: {
            Accept: 'application/json',
            'Content-Type': 'application/json',
            ...authHeaders(),
          },
          body: JSON.stringify({ quantity: quantite }),
        }
      )

      const data: ReponsePanier & { error?: string } =
        await response.json()

      if (!response.ok) {
        throw new Error(data.error || 'Impossible de modifier la quantité.')
      }

      setArticles(data.cart.items)
      await chargerTotaux(data.cart.items)
    } catch (err) {
      setErreur(
        err instanceof Error ? err.message : 'Une erreur est survenue.'
      )
    } finally {
      setActionEnCours(false)
    }
  }

  async function retirer(productId: string) {
    try {
      setActionEnCours(true)
      setErreur('')
      setMessage('')

      const response = await fetch(
        `${API_BASE_URL}/cart/items/${productId}`,
        {
          method: 'DELETE',
          credentials: 'include',
          headers: {
            Accept: 'application/json',
            ...authHeaders(),
          },
        }
      )

      const data: ReponsePanier & { error?: string } =
        await response.json()

      if (!response.ok) {
        throw new Error(data.error || 'Impossible de retirer cet article.')
      }

      setArticles(data.cart.items)
      await chargerTotaux(data.cart.items)
    } catch (err) {
      setErreur(
        err instanceof Error ? err.message : 'Une erreur est survenue.'
      )
    } finally {
      setActionEnCours(false)
    }
  }

  async function appliquerPromo() {
    try {
      setErreur('')
      setMessage('')
      await chargerTotaux(articles, codePromo.trim())
      setMessage('Code promo vérifié.')
    } catch (err) {
      setErreur(
        err instanceof Error ? err.message : 'Code promo invalide.'
      )
    }
  }

  const sousTotal = articles.reduce(
    (total, article) =>
      total + Number(article.prix) * article.quantite,
    0
  )

  return (
    <main className="contenu-page">
      <div className="entete-page">
        <h1 className="titre-page">Panier</h1>
      </div>

      <div className="contenu panier">
        <section className="carte panier__articles" aria-labelledby="t-articles">
          <h2 id="t-articles" className="titre-carte">Articles</h2>
          <hr className="separateur" />

          {loading && <p>Chargement du panier...</p>}

          {erreur && <p role="alert">{erreur}</p>}
          {message && <p>{message}</p>}

          {!loading && articles.length === 0 && (
            <p className="panier__vide">Ton panier est vide.</p>
          )}

          <ul className="panier__liste">
            {articles.map((article) => (
              <li key={article.productId} className="panier__article">
                {article.imageUrl ? (
                  <img
                    className="panier__miniature"
                    src={article.imageUrl}
                    alt={article.nom}
                  />
                ) : (
                  <div
                    className="image-vide panier__miniature"
                    aria-hidden="true"
                  />
                )}

                <div className="panier__infos">
                  <p className="panier__nom">{article.nom}</p>

                  {!article.isActive && (
                    <p>Ce produit n'est plus disponible.</p>
                  )}

                  <div className="panier__ligne">
                    <Quantite
                      valeur={article.quantite}
                      onChange={(q) => changerQuantite(article.productId, q)}
                    />
                    <span className="panier__prix">
                      {formaterPrix(article.prix)}
                    </span>
                  </div>

                  <button
                    type="button"
                    className="panier__retirer"
                    onClick={() => retirer(article.productId)}
                    disabled={actionEnCours}
                  >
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
            <div>
              <dt>Sous-total</dt>
              <dd>
                {formaterPrix(totaux?.subtotalExclTax ?? sousTotal)}
              </dd>
            </div>

            {totaux?.totalVat !== undefined && (
              <div>
                <dt>TVA</dt>
                <dd>{formaterPrix(totaux.totalVat)}</dd>
              </div>
            )}

            {totaux?.discountAmount !== undefined && (
              <div>
                <dt>Réduction</dt>
                <dd>- {formaterPrix(totaux.discountAmount)}</dd>
              </div>
            )}
          </dl>

          <div className="panier__total">
            <p className="panier__total-ligne">
              <span>Total</span>
              <span>
                {formaterPrix(totaux?.finalTotalInclTax ?? sousTotal)}
              </span>
            </p>

            <label htmlFor="promo" className="panier__promo-label">
              Code Promo
            </label>

            <input
              id="promo"
              className="panier__promo"
              type="text"
              placeholder="..."
              value={codePromo}
              onChange={(e) => setCodePromo(e.target.value)}
            />

            <button
              type="button"
              className="panier__appliquer"
              onClick={appliquerPromo}
              disabled={articles.length === 0}
            >
              Appliquer
            </button>
          </div>

          <button
            type="button"
            className="bouton bouton--plein bouton--large"
            disabled={articles.length === 0}
          >
            Passer la commande
          </button>
        </aside>

        <Link
          to="/produits"
          className="bouton bouton--pointille panier__retour"
        >
          Retour à la boutique
        </Link>
      </div>
    </main>
  )
}
