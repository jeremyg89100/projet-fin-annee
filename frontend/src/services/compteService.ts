import { API_BASE_URL } from './apiConfig';

export type Profil = {
  nom: string;
  prenom: string;
  email: string;
};

export class NonConnecteError extends Error {
  constructor() {
    super('Tu dois être connecté pour accéder à cette page.');
    this.name = 'NonConnecteError';
  }
}

async function requete(chemin: string, options: RequestInit = {}): Promise<Response> {
  try {
    return await fetch(`${API_BASE_URL}${chemin}`, {
      credentials: 'include',
      ...options,
      headers: { 'Content-Type': 'application/json', ...options.headers },
    });
  } catch {
    throw new Error('Impossible de joindre le serveur, réessaie plus tard.');
  }
}

async function lireMessage(res: Response, defaut: string): Promise<string> {
  try {
    const data = await res.json();
    return data.message ?? data.error ?? defaut;
  } catch {
    return defaut;
  }
}

export async function getMe(): Promise<Profil> {
  const res = await requete('/auth/me', { method: 'GET' });

  if (res.status === 401 || res.status === 403) throw new NonConnecteError();
  if (!res.ok) throw new Error(await lireMessage(res, 'Impossible de récupérer ton compte pour le moment.'));

  const data = await res.json();
  const utilisateur = data.user ?? data.data ?? data;

  return {
    nom: utilisateur.nom ?? utilisateur.lastName ?? '',
    prenom: utilisateur.prenom ?? utilisateur.firstName ?? '',
    email: utilisateur.email ?? '',
  };
}

export async function logout(): Promise<void> {
  const res = await requete('/auth/logout', { method: 'POST' });

  if (!res.ok && res.status !== 401) {
    throw new Error(await lireMessage(res, 'La déconnexion a échoué, réessaie plus tard.'));
  }
}

export async function demanderReinitialisation(email: string): Promise<void> {
  const res = await requete('/auth/forgot-password', {
    method: 'POST',
    body: JSON.stringify({ email }),
  });

  if (!res.ok) {
    throw new Error(await lireMessage(res, "Impossible d'envoyer le mail pour le moment."));
  }
}