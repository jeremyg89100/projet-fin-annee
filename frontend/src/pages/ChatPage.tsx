import { useState, type FormEvent } from "react";
import { Navigate } from "react-router-dom";
import { PageHeader } from "../components/ui/PageHeader";
import { useChat } from "../hooks/useChat";
import { useCurrentUser } from "../hooks/useCurrentUser";
import { PATHS } from "../routes/paths";
import "../styles/pages/chat.css";

const ROLE_CLASS: Record<string, string> = { ADMIN: "admin", EDITOR: "gerant" };

export function ChatPage() {
  const { user, hasRole } = useCurrentUser();

  if (!user) return <Navigate to={PATHS.login} replace />;
  if (!hasRole(["EDITOR", "ADMIN"])) return <ChatForbidden />;

  return <ChatRoom userId={user.id} />;
}

function ChatForbidden() {
  return (
    <main className="contenu-page">
      <PageHeader title="Chat" withGear />
      <div className="contenu chat">
        <p>Le chat est réservé aux éditeurs et aux administrateurs.</p>
      </div>
    </main>
  );
}

function ChatRoom({ userId }: { userId: string }) {
  const { messages, status, typingAuthor, sendMessage, notifyTyping } =
    useChat();
  const [isComposerOpen, setIsComposerOpen] = useState(false);
  const [draft, setDraft] = useState("");
  const [sendError, setSendError] = useState<string | null>(null);
  const [isSending, setIsSending] = useState(false);

  if (status === "unauthorized") return <Navigate to={PATHS.login} replace />;
  if (status === "forbidden") return <ChatForbidden />;

  const closeComposer = () => {
    setIsComposerOpen(false);
    setSendError(null);
  };

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const text = draft.trim();
    if (!text || isSending) return;

    setIsSending(true);
    setSendError(null);
    const error = await sendMessage(text);
    setIsSending(false);

    if (error) {
      setSendError(error);
      return;
    }
    // Le message s'affiche quand le serveur le rediffuse (donc une fois enregistré en base).
    setDraft("");
    closeComposer();
  };

  let statusLine = "";
  if (typingAuthor) statusLine = `${typingAuthor} est en train d'écrire…`;
  else if (status === "connecting") statusLine = "Connexion au chat…";
  else if (status === "error")
    statusLine = "Connexion perdue, nouvelle tentative…";

  return (
    <main className="contenu-page">
      <PageHeader title="Chat" withGear />

      <div className="contenu chat">
        <section className="carte chat__fil" aria-label="Messages">
          {status === "connected" && messages.length === 0 && (
            <p className="chat__frappe">Aucun message pour le moment.</p>
          )}
          {messages.map((message, index) => (
            <div key={message.id}>
              {index > 0 && <hr className="separateur chat__sep" />}
              <article
                className={`chat__message chat__message--${message.userId === userId ? "gauche" : "droite"} chat__message--${ROLE_CLASS[message.role] ?? "moderateur"}`}
              >
                <span className="chat__auteur">{message.author}</span>
                <p className="chat__bulle">{message.text}</p>
              </article>
            </div>
          ))}
          {statusLine && (
            <>
              <hr className="separateur chat__sep" />
              <p className="chat__frappe">{statusLine}</p>
            </>
          )}
        </section>

        <button
          type="button"
          className="bouton bouton--contour chat__bouton"
          disabled={status !== "connected"}
          onClick={() => setIsComposerOpen(true)}
        >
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
            onSubmit={submit}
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
                maxLength={1000}
                onChange={(event) => {
                  setDraft(event.target.value);
                  notifyTyping();
                }}
                autoFocus
              />
            </div>
            {sendError && <p role="alert">{sendError}</p>}
            <div className="chat__actions">
              <button
                type="button"
                className="bouton bouton--pointille"
                onClick={closeComposer}
              >
                Annuler
              </button>
              <button
                type="submit"
                className="bouton bouton--plein"
                disabled={isSending}
              >
                Transmettre
              </button>
            </div>
          </form>
        </div>
      )}
    </main>
  );
}
