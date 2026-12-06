import { apiRequest } from './client';
import type { ContactMessage } from '../types/contact';
import { wait } from '../utils/wait';

/** Passer à `false` quand la route POST /send-mail existera côté backend. */
const USE_SIMULATION = true;

async function simulateSend(message: ContactMessage): Promise<void> {
  await wait(1200);
  if (message.email === 'erreur@serveur.fr') {
    throw new Error('Une erreur est survenue, réessaie plus tard.');
  }
}

export async function sendContactMessage(message: ContactMessage): Promise<void> {
  if (USE_SIMULATION) return simulateSend(message);
  await apiRequest('/send-mail', {
    method: 'POST',
    body: { nom: message.name, email: message.email, sujet: message.subject, message: message.message },
  });
}
