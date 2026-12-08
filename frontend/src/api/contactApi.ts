import { apiRequest } from './client';
import type { ContactMessage } from '../types/contact';

export async function sendContactMessage(message: ContactMessage): Promise<void> {
  await apiRequest('/user-requests', {
    method: 'POST',
    body: {
      nom: message.name,
      email: message.email,
      sujet: message.subject,
      message: message.message,
    },
  });
}
