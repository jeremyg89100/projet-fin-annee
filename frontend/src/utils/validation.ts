const REGEX_EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export function estVide(valeur: string): boolean {
  return valeur.trim() === ''
}

export function estEmailValide(email: string): boolean {
  return REGEX_EMAIL.test(email.trim())
}

export type ValeursContact = {
  nom: string
  email: string
  sujet: string
  message: string
}

export type ErreursContact = Partial<Record<keyof ValeursContact, string>>

export function validerContact(v: ValeursContact): ErreursContact {
  const erreurs: ErreursContact = {}
  if (estVide(v.nom)) erreurs.nom = 'Le nom est obligatoire.'
  if (estVide(v.email)) erreurs.email = "L'email est obligatoire."
  else if (!estEmailValide(v.email)) erreurs.email = "Le format de l'email n'est pas valide."
  if (estVide(v.sujet)) erreurs.sujet = 'Le sujet est obligatoire.'
  if (estVide(v.message)) erreurs.message = 'Le message est obligatoire.'
  return erreurs
}