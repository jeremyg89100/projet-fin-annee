import { useState, type FormEvent } from 'react'
import '../styles/contact.css'

export default function Contact() {
  const [envoye, setEnvoye] = useState(false)

  function envoyer(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setEnvoye(true)
  }

  return (
    <main className="contenu-page">
      <div className="entete-page">
        <p className="surtitre">Journal de bord</p>
        <h1 className="titre-page">Nous contacter</h1>
        <p className="sous-titre">
          Une question sur une commande ou un produit ? Envoie un message, la colonie répond sous 48 h.
        </p>
      </div>

      <div className="contenu contact">
        <form className="carte contact__formulaire" onSubmit={envoyer}>
          <div className="champ">
            <label htmlFor="nom">Nom</label>
            <input id="nom" type="text" autoComplete="name" required />
          </div>
          <div className="champ">
            <label htmlFor="email">Adresse e-mail</label>
            <input id="email" type="email" autoComplete="email" required />
          </div>
          <div className="champ">
            <label htmlFor="sujet">Sujet de discussion</label>
            <input id="sujet" type="text" required />
          </div>
          <div className="champ">
            <label htmlFor="message">Message</label>
            <textarea id="message" placeholder="Décris ta demande" required />
          </div>

          {envoye && <p className="contact__confirmation" role="status">Message transmis à la colonie.</p>}

          <button type="submit" className="bouton bouton--contour bouton--large">Transmettre</button>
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
