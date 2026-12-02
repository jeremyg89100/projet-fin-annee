import type { LoginFormPayload, RegisterFormPayload } from '../types/auth.types';

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export async function simulateLogin(payload: LoginFormPayload): Promise<void> {
  await wait(1000);

  if (payload.email === 'inconnu@colonie.fr' || payload.password === 'mauvais') {
    throw new Error('Email ou mot de passe incorrect.');
  }
  if (payload.email === 'erreur@serveur.fr') {
    throw new Error('Une erreur est survenue, réessaie plus tard.');
  }
}

export async function simulateRegister(payload: RegisterFormPayload): Promise<void> {
  await wait(1200);

  if (payload.email === 'deja@utilise.fr') {
    throw new Error('Cet email est déjà utilisé.');
  }
  if (payload.email === 'erreur@serveur.fr') {
    throw new Error('Une erreur est survenue, réessaie plus tard.');
  }
}

export async function simulateResendMail(email: string): Promise<void> {
  await wait(1000);

  if (email === 'erreur@serveur.fr') {
    throw new Error("Impossible de renvoyer le mail pour l'instant.");
  }
}