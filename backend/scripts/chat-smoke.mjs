// Test manuel du chat Socket.IO (sans passer par le front).
// Usage (depuis la racine du projet, backend lancé dans Docker) :
//   docker compose exec backend node scripts/chat-smoke.mjs <TOKEN>              -> affiche l'historique
//   docker compose exec backend node scripts/chat-smoke.mjs <TOKEN> "Bonjour"    -> envoie un message
import { io } from "socket.io-client";

const [token, text] = process.argv.slice(2);
if (!token) {
  console.log(
    'Usage : node scripts/chat-smoke.mjs <TOKEN> ["message à envoyer"]',
  );
  process.exit(1);
}

const socket = io(`http://localhost:${process.env.PORT ?? 3000}`, {
  auth: { token },
  reconnection: false,
});

// Filet de sécurité : on ne reste jamais bloqué
setTimeout(() => {
  console.log("Pas de réponse au bout de 5 s.");
  process.exit(1);
}, 5000).unref();

socket.on("connect_error", (error) => {
  console.log(`Connexion refusée : ${error.message}`);
  process.exit(1);
});

socket.on("chat:history", (history) => {
  console.log(`Connecté. Historique : ${history.length} message(s)`);
  for (const m of history) {
    console.log(`   [${m.sentAt}] ${m.author} (${m.role}) : ${m.text}`);
  }

  if (!text) {
    socket.disconnect();
    return;
  }

  socket.emit("chat:send", { text }, (reponse) => {
    console.log(
      reponse.ok
        ? "Message accepté par le serveur"
        : `Refusé : ${reponse.error}`,
    );
  });
});

socket.on("chat:message", (m) => {
  console.log(`Reçu en direct : ${m.author} (${m.role}) : ${m.text}`);
  socket.disconnect();
});
