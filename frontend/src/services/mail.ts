import { API_BASE_URL } from './apiConfig';

export type DonneesMail = {
  nom: string
  email: string
  sujet: string
  message: string
}

const SIMULATION = true

function attendre(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

async function envoyerMailSimule(donnees: DonneesMail): Promise<void> {
  await attendre(1200)

  if (donnees.email === 'deja@utilise.fr') {
    throw new Error('Cet email est déjà utilisé')
  }
  if (donnees.email === 'erreur@serveur.fr') {
    throw new Error('Une erreur est survenue, réessaie plus tard.')
  }
}

async function envoyerMailReel(donnees: DonneesMail): Promise<void> {
  const reponse = await fetch(`${API_BASE_URL}/send-mail`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(donnees),
  })

  if (!reponse.ok) {
    const corps = await reponse.json().catch(() => null)
    throw new Error(corps?.message ?? 'Une erreur est survenue, réessaie plus tard.')
  }
}

export function envoyerMail(donnees: DonneesMail): Promise<void> {
  return SIMULATION ? envoyerMailSimule(donnees) : envoyerMailReel(donnees)
}