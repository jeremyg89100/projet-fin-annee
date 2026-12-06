import { useState, type FormEvent } from 'react';
import { PageHeader } from '../components/ui/PageHeader';
import '../styles/pages/chat.css';

type ChatRole = 'admin' | 'gerant' | 'moderateur';
type ChatSide = 'gauche' | 'droite';

interface ChatMessage {
  id: number;
  author: string;
  role: ChatRole;
  side: ChatSide;
  text: string;
}

const INITIAL_MESSAGES: ChatMessage[] = [
  { id: 1, author: 'Admin', role: 'admin', side: 'gauche', text: 'Bonjour à tous !' },
  { id: 2, author: 'Gérant', role: 'gerant', side: 'droite', text: 'Lorem ipsum dolor sit amet, consectetur adipiscing elit.' },
  {
    id: 3,
    author: 'Modérateur',
    role: 'moderateur',
    side: 'droite',
    text: 'Sed do eiusmod tempor incididunt ut labore et dolore magna aliqua.',
  },
];

export function ChatPage() {
  const [messages, setMessages] = useState(INITIAL_MESSAGES);
  const [isComposerOpen, setIsComposerOpen] = useState(false);
  const [draft, setDraft] = useState('');

  const closeComposer = () => setIsComposerOpen(false);

  const sendMessage = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const text = draft.trim();
    if (!text) return;

    setMessages((current) => [...current, { id: Date.now(), author: 'Moi', role: 'admin', side: 'gauche', text }]);
    setDraft('');
    closeComposer();
  };

  return (
    <main className="contenu-page">
      <PageHeader title="Chat" withGear />

      <div className="contenu chat">
        <section className="carte chat__fil" aria-label="Messages">
          {messages.map((message, index) => (
            <div key={message.id}>
              {index > 0 && <hr className="separateur chat__sep" />}
              <article className={`chat__message chat__message--${message.side} chat__message--${message.role}`}>
                <span className="chat__auteur">{message.author}</span>
                <p className="chat__bulle">{message.text}</p>
              </article>
            </div>
          ))}
          <hr className="separateur chat__sep" />
          <p className="chat__frappe">Quelqu'un est en train de transmettre…</p>
        </section>

        <button type="button" className="bouton bouton--contour chat__bouton" onClick={() => setIsComposerOpen(true)}>
          Transmettre un message
        </button>
      </div>

      {isComposerOpen && (
        <div className="chat__fond" role="presentation" onClick={closeComposer}>
          <form
            className="carte rivete chat__popup"
            role="dialog"
            aria-modal="true"
            aria-labelledby="chat-composer-title"
            onClick={(event) => event.stopPropagation()}
            onSubmit={sendMessage}
          >
            <span className="rivets" aria-hidden="true" />
            <h2 id="chat-composer-title" className="titre-carte">
              Nouveau message
            </h2>
            <div className="champ">
              <label htmlFor="chat-message">Message</label>
              <textarea
                id="chat-message"
                placeholder="Écris ton message…"
                value={draft}
                onChange={(event) => setDraft(event.target.value)}
                autoFocus
              />
            </div>
            <div className="chat__actions">
              <button type="button" className="bouton bouton--pointille" onClick={closeComposer}>
                Annuler
              </button>
              <button type="submit" className="bouton bouton--plein">
                Transmettre
              </button>
            </div>
          </form>
        </div>
      )}
    </main>
  );
}
