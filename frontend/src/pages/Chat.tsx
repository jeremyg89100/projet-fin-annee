import { useState, type FormEvent } from 'react'
import rouage from '../assets/rouage.svg'
import '../styles/chat.css'

type Message = {
  id: number
  auteur: string
  role: 'admin' | 'gerant' | 'moderateur'
  cote: 'gauche' | 'droite'
  texte: string
}

const messagesDepart: Message[] = [
  { id: 1, auteur: 'Admin', role: 'admin', cote: 'gauche', texte: 'Bonjour à tous !' },
  { id: 2, auteur: 'Gérant', role: 'gerant', cote: 'droite', texte: 'Lorem ipsum dolor sit amet, consectetur adipiscing elit.' },
  { id: 3, auteur: 'Modérateur', role: 'moderateur', cote: 'droite', texte: 'Sed do eiusmod tempor incididunt ut labore et dolore magna aliqua.' },
]

export default function Chat() {
  const [messages, setMessages] = useState<Message[]>(messagesDepart)
  const [popupOuverte, setPopupOuverte] = useState(false)
  const [brouillon, setBrouillon] = useState('')

  function envoyer(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (!brouillon.trim()) return
    setMessages([
      ...messages,
      { id: Date.now(), auteur: 'Moi', role: 'admin', cote: 'gauche', texte: brouillon.trim() },
    ])
    setBrouillon('')
    setPopupOuverte(false)
  }

  return (
    <main className="contenu-page">
      <div className="entete-page">
        <img className="rouage-deco" src={rouage} width={160} height={160} alt="" />
        <h1 className="titre-page">Chat</h1>
      </div>

      <div className="contenu chat">
        <section className="carte chat__fil" aria-label="Messages">
          {messages.map((m, i) => (
            <div key={m.id}>
              {i > 0 && <hr className="separateur chat__sep" />}
              <article className={`chat__message chat__message--${m.cote} chat__message--${m.role}`}>
                <span className="chat__auteur">{m.auteur}</span>
                <p className="chat__bulle">{m.texte}</p>
              </article>
            </div>
          ))}
          <hr className="separateur chat__sep" />
          <p className="chat__frappe">Quelqu'un est en train de transmettre…</p>
        </section>

        <button type="button" className="bouton bouton--contour chat__bouton" onClick={() => setPopupOuverte(true)}>
          Transmettre un message
        </button>
      </div>

      {popupOuverte && (
        <div className="chat__fond" role="presentation" onClick={() => setPopupOuverte(false)}>
          <form
            className="carte rivete chat__popup"
            role="dialog"
            aria-modal="true"
            aria-labelledby="t-popup"
            onClick={(e) => e.stopPropagation()}
            onSubmit={envoyer}
          >
            <span className="rivets" aria-hidden="true" />
            <h2 id="t-popup" className="titre-carte">Nouveau message</h2>
            <div className="champ">
              <label htmlFor="message">Message</label>
              <textarea
                id="message"
                placeholder="Écris ton message…"
                value={brouillon}
                onChange={(e) => setBrouillon(e.target.value)}
                autoFocus
              />
            </div>
            <div className="chat__actions">
              <button type="button" className="bouton bouton--pointille" onClick={() => setPopupOuverte(false)}>
                Annuler
              </button>
              <button type="submit" className="bouton bouton--plein">Transmettre</button>
            </div>
          </form>
        </div>
      )}
    </main>
  )
}
