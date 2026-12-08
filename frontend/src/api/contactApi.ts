import { apiRequest } from './client';
import type { ContactMessage } from '../types/contact';

export async function sendContactMessage(message: ContactMessage): Promise<void> {
  await apiRequest('/user-requests', {
    method: 'POST',
    body: {
      name: message.name,
      email: message.email,
      subject: message.subject,
      message: message.message,
    },
  });
}
