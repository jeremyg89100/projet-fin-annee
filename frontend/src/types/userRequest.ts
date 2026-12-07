/** Demande envoyée depuis le formulaire de contact. */
export interface UserRequest {
  id: string;
  name: string;
  email: string;
  subject: string;
  message: string;
  createdAt: string | null;
}
