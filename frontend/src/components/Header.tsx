import { useEffect, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import BoutonDeconnexion from './BoutonDeconnexion'
import { getToken } from '../services/session'

export type UserRole = 'USER' | 'EDITOR' | 'ADMIN'

export interface AuthUserSummary {
  id: string
  firstName: string
  lastName: string
  email: string
  role: UserRole
  isEmailVerified: boolean
}

type LienConfig = {
  vers: string
  texte: string
  roles?: UserRole[]
  authOnly?: boolean
  guestOnly?: boolean
}

const liens: LienConfig[] = [
  { vers: '/', texte: 'Accueil' },
  { vers: '/produits', texte: 'Produits' },
  { vers: '/panier', texte: 'Panier' },
  { vers: '/calendrier', texte: 'Agenda' },
  { vers: '/contact', texte: 'Contact' },
  { vers: '/chat', texte: 'Chat admin', roles: ['EDITOR', 'ADMIN'] },
  { vers: '/connexion', texte: 'Connexion', guestOnly: true },
  { vers: '/inscription', texte: 'Créer un compte', guestOnly: true },
  { vers: '/compte', texte: 'Mon compte', authOnly: true },
  { vers: '/admin', texte: 'Administration', roles: ['ADMIN'] },
]

function decoderPayloadJwt(token: string): Record<string, unknown> | null {
  if (!token) return null
  try {
    const parties = token.split('.')
    if (parties.length !== 3) return null

    const base64 = parties[1].replace(/-/g, '+').replace(/_/g, '/')
    const json = decodeURIComponent(
      atob(base64)
        .split('')
        .map((c) => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2))
        .join('')
    )
    return JSON.parse(json)
  } catch {
    return null
  }
}

export default function Header() {
  const [ouvert, setOuvert] = useState(false)
  const [searchParams] = useSearchParams()
  const tokenUrl = searchParams.get('token') ?? ''

  // Utilise en priorité ?token= dans l'URL, sinon getToken() depuis authService.ts
  const token = tokenUrl || getToken() || ''

  const utilisateur = useMemo<AuthUserSummary | null>(() => {
    const payload = decoderPayloadJwt(token)
    if (!payload) return null

    const roleBrut = String(payload.role ?? 'USER').toUpperCase()
    const role: UserRole =
      roleBrut === 'ADMIN' || roleBrut === 'EDITOR' ? roleBrut : 'USER'

    return {
      id: String(payload.userId ?? payload.sub ?? payload.id ?? ''),
      firstName: String(payload.firstName ?? ''),
      lastName: String(payload.lastName ?? ''),
      email: String(payload.email ?? ''),
      role,
      isEmailVerified: Boolean(payload.isEmailVerified ?? true),
    }
  }, [token])

  useEffect(() => {
    console.log('token:', token || '(aucun)')
    console.log('utilisateur:', utilisateur)
    console.log('role:', utilisateur?.role ?? null)
  }, [token, utilisateur])

  const liensVisibles = liens.filter((lien) => {
    if (lien.roles) return utilisateur ? lien.roles.includes(utilisateur.role) : false
    if (lien.authOnly) return Boolean(utilisateur)
    if (lien.guestOnly) return !utilisateur
    return true
  })

  return (
    <>
      <header className="en-tete">
        <Link to="/" className="logo" aria-label="Accueil">Logo</Link>
        <div className="menu-conteneur">
          <button
            className="menu"
            type="button"
            aria-expanded={ouvert}
            onClick={() => setOuvert(!ouvert)}
          >
            menu déroulant
            <svg width="10" height="10" viewBox="0 0 10 10" aria-hidden="true">
              <path d={ouvert ? 'M1 7l4-4 4 4' : 'M1 3l4 4 4-4'} fill="none" stroke="#daa078" strokeWidth="1.4" />
            </svg>
          </button>
          {ouvert && (
            <nav className="menu-liste">
              {liensVisibles.map((lien) => (
                <Link key={lien.vers} to={lien.vers} onClick={() => setOuvert(false)}>
                  {lien.texte}
                </Link>
              ))}
              {utilisateur && (
                <BoutonDeconnexion className="deconnexion__menu" onDeconnecte={() => setOuvert(false)} />
              )}
            </nav>
          )}
        </div>
      </header>
      <hr className="filet" />
    </>
  )
}
