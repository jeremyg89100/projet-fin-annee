import { useState, type ChangeEvent, type FormEvent } from 'react'
import LienRetour from '../components/LienRetour'
import { envoyerMail } from '../services/mail'
import { validerContact, type ErreursContact, type ValeursContact } from '../utils/validation'
import '../styles/contact.css'

const VIDE: ValeursContact = { nom: '', email: '', sujet: '', message: '' }

export default function Contact() {
  const [valeurs, setValeurs] = useState<ValeursContact>(VIDE)
  const [erreurs, setErreurs] = useState<ErreursContact>({})
  const [chargement, setChargement] = useState(false)
  const [erreurServeur, setErreurServeur] = useState<string | null>(null)
  const [succes, setSucces] = useState(false)

  function changer(e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) {
    const { name, value } = e.target
    setValeurs({ ...valeurs, [name]: value })
    setErreurs({ ...erreurs, [name]: undefined })
  }

  async function envoyer(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (chargement) return

    const nouvellesErreurs = validerContact(valeurs)
    setErreurs(nouvellesErreurs)
    if (Object.keys(nouvellesErreurs).length > 0) return

    setChargement(true)
    setErreurServeur(null)
    setSucces(false)

    try {
      await envoyerMail(valeurs)
      setSucces(true)
      setValeurs(VIDE)
    } catch (err) {
      setErreurServeur(err instanceof Error ? err.message : 'Erreur réseau.')
    } finally {
      setChargement(false)
    }
  }

  return (
    <main className="contenu-page">
      <LienRetour vers="/" texte="Retour à l'accueil" />
      <div className="entete-page">
        <p className="surtitre">Journal de bord</p>
        <h1 className="titre-page">Nous contacter</h1>
        <p className="sous-titre">
          Une question sur une commande ou un produit ? Envoie un message, la colonie répond sous 48 h.
        </p>
      </div>

      <div className="contenu contact">
        <form className="carte contact__formulaire" onSubmit={envoyer} noValidate>
          <div className="champ">
            <label htmlFor="nom">Nom</label>
            <input id="nom" name="nom" type="text" autoComplete="name"
              value={valeurs.nom} onChange={changer}
              aria-invalid={!!erreurs.nom} aria-describedby="erreur-nom" />
            {erreurs.nom && <p id="erreur-nom" className="contact__erreur">{erreurs.nom}</p>}
          </div>

          <div className="champ">
            <label htmlFor="email">Adresse e-mail</label>
            <input id="email" name="email" type="email" autoComplete="email"
              value={valeurs.email} onChange={changer}
              aria-invalid={!!erreurs.email} aria-describedby="erreur-email" />
            {erreurs.email && <p id="erreur-email" className="contact__erreur">{erreurs.email}</p>}
          </div>

          <div className="champ">
            <label htmlFor="sujet">Sujet de discussion</label>
            <input id="sujet" name="sujet" type="text"
              value={valeurs.sujet} onChange={changer}
              aria-invalid={!!erreurs.sujet} aria-describedby="erreur-sujet" />
            {erreurs.sujet && <p id="erreur-sujet" className="contact__erreur">{erreurs.sujet}</p>}
          </div>

          <div className="champ">
            <label htmlFor="message">Message</label>
            <textarea id="message" name="message" placeholder="Décris ta demande"
              value={valeurs.message} onChange={changer}
              aria-invalid={!!erreurs.message} aria-describedby="erreur-message" />
            {erreurs.message && <p id="erreur-message" className="contact__erreur">{erreurs.message}</p>}
          </div>

          {erreurServeur && <p className="contact__erreur contact__erreur--serveur" role="alert">{erreurServeur}</p>}
          {succes && <p className="contact__confirmation" role="status">Message transmis à la colonie.</p>}

          <button type="submit" className="bouton bouton--contour bouton--large" disabled={chargement}>
            {chargement ? 'Envoi en cours…' : 'Confirmer'}
          </button>
        </form>

        <aside className="carte contact__infos" aria-label="Coordonnées">
          <div className="contact__info">
            <p className="contact__info-titre">E-mail</p>
            <p className="contact__info-valeur">contact@exemple.com</p>
          </div>
          <div className="contact__trait" aria-hidden="true" />
          <div className="contact__info">
            <p className="contact__info-titre">Numéro</p>
            <p className="contact__info-valeur">01 23 45 67 89</p>
          </div>
        </aside>
      </div>
    </main>
  )
}