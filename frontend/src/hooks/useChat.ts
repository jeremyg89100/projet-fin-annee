import { useCallback, useEffect, useRef, useState } from "react";
import { io, type Socket } from "socket.io-client";
import { getToken } from "../api/tokenStorage";
import { API_ORIGIN } from "../api/client";

export interface ChatMessage {
  id: string;
  userId: string;
  author: string;
  role: string;
  text: string;
  sentAt: string;
}

export type ChatStatus =
  | "connecting"
  | "connected"
  | "unauthorized"
  | "forbidden"
  | "error";

type SendAck = { ok: true } | { ok: false; error: string };

const SEND_TIMEOUT_MS = 5000;
const TYPING_DISPLAY_MS = 3000;
const TYPING_THROTTLE_MS = 1500;

/** Connexion Socket.IO au chat : historique, messages en direct et indicateur de frappe. */
export function useChat() {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [status, setStatus] = useState<ChatStatus>(() =>
    getToken() ? "connecting" : "unauthorized",
  );
  const [typingAuthor, setTypingAuthor] = useState<string | null>(null);
  const socketRef = useRef<Socket | null>(null);
  const lastTypingSentRef = useRef(0);

  useEffect(() => {
    const token = getToken();
    if (!token) return;

    // Même origine : le proxy Vite redirige /socket.io vers le backend.
    // En prod : connexion directe au back (API_ORIGIN). En dev : même origine via proxy Vite.
    const socket = API_ORIGIN
      ? io(API_ORIGIN, { auth: { token } })
      : io({ auth: { token } });
    socketRef.current = socket;
    let typingTimeout: ReturnType<typeof setTimeout> | undefined;

    socket.on("connect", () => setStatus("connected"));

    socket.on("disconnect", (reason) => {
      if (reason !== "io client disconnect") setStatus("connecting");
    });

    // Le serveur refuse la connexion avec UNAUTHORIZED (token absent, expiré, compte banni)
    // ou FORBIDDEN (rôle autre qu'éditeur ou administrateur).
    socket.on("connect_error", (error) => {
      if (error.message === "UNAUTHORIZED") setStatus("unauthorized");
      else if (error.message === "FORBIDDEN") setStatus("forbidden");
      else setStatus("error");
    });

    socket.on("chat:history", (history: ChatMessage[]) => setMessages(history));

    socket.on("chat:message", (message: ChatMessage) => {
      setMessages((current) =>
        current.some((item) => item.id === message.id)
          ? current
          : [...current, message],
      );
    });

    socket.on("chat:typing", ({ author }: { author: string }) => {
      setTypingAuthor(author);
      clearTimeout(typingTimeout);
      typingTimeout = setTimeout(
        () => setTypingAuthor(null),
        TYPING_DISPLAY_MS,
      );
    });

    return () => {
      clearTimeout(typingTimeout);
      socket.disconnect();
      socketRef.current = null;
    };
  }, []);

  /** Envoie un message. Renvoie `null` si le serveur l'a enregistré, sinon le texte de l'erreur. */
  const sendMessage = useCallback((text: string): Promise<string | null> => {
    const socket = socketRef.current;
    if (!socket?.connected) {
      return Promise.resolve(
        "Pas de connexion au serveur, réessaie dans un instant.",
      );
    }

    return new Promise((resolve) => {
      socket
        .timeout(SEND_TIMEOUT_MS)
        .emit(
          "chat:send",
          { text },
          (error: Error | null, response?: SendAck) => {
            if (error)
              resolve("Le serveur n'a pas répondu, message non envoyé.");
            else
              resolve(
                response?.ok ? null : (response?.error ?? "Message refusé."),
              );
          },
        );
    });
  }, []);

  const notifyTyping = useCallback(() => {
    const now = Date.now();
    if (now - lastTypingSentRef.current < TYPING_THROTTLE_MS) return;
    lastTypingSentRef.current = now;
    socketRef.current?.emit("chat:typing");
  }, []);

  return { messages, status, typingAuthor, sendMessage, notifyTyping };
}
