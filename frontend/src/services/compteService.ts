import { API_BASE_URL } from './apiConfig';
import { authHeaders, clearToken } from './session';

const ROUTE_DASHBOARD = '/dashboard';
const ROUTE_ME = '/auth/me';
const ROUTE_MODIFIER_EMAIL = '/auth/update-email';
const ROUTE_MODIFIER_MOT_DE_PASSE = '/auth/update-password';
const ROUTE_A2F = '/auth/toggle-2fa';

export type Profil = {
  nom: string;
  prenom: string;
  email: string;
  a2fActive: boolean;
};

export class NonConnecteError extends Error {
  constructor() {
    super('Tu dois être connecté pour accéder à cette page.');
    this.name = 'NonConnecteError';
  }
}

export class NonVerifieError extends Error {
  email?: string;

  constructor(email?: string) {
    super("Ton compte n'est pas encore vérifié.");
    this.name = 'NonVerifieError';
    this.email = email;
  }
}

async function requete(chemin: string, options: RequestInit = {}): Promise<Response> {
  try {
    const res = await fetch(`${API_BASE_URL}${chemin}`, {
      ...options,
      headers: { 'Content-Type': 'application/json', ...authHeaders(), ...options.headers },
    });
    if (res.status === 401) clearToken();
    return res;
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

export async function getDashboard(): Promise<Profil> {
  const res = await requete(ROUTE_DASHBOARD, { method: 'GET' });
  const data = await res.json().catch(() => ({}));

  if (res.status === 401) throw new NonConnecteError();
  if (!res.ok) throw new Error(data.message ?? data.error ?? `Impossible de charger ton compte (erreur ${res.status}).`);

  const resMe = await requete(ROUTE_ME, { method: 'GET' });
  const dataMe = await resMe.json().catch(() => ({}));
  const utilisateur = resMe.ok ? (dataMe.user ?? {}) : {};

  if (utilisateur.isEmailVerified === false) throw new NonVerifieError(data.mail ?? utilisateur.email);

  return {
    nom: data.nom ?? utilisateur.lastName ?? '',
    prenom: data.prenom ?? utilisateur.firstName ?? '',
    email: data.mail ?? utilisateur.email ?? '',
    a2fActive: Boolean(utilisateur.is2FA),
  };
}

export async function modifierEmail(email: string): Promise<void> {
  const res = await requete(ROUTE_MODIFIER_EMAIL, {
    method: 'PATCH',
    body: JSON.stringify({ email }),
  });

  if (res.status === 401) throw new NonConnecteError();
  if (!res.ok) {
    throw new Error(await lireMessage(res, `Impossible de modifier l'adresse mail (erreur ${res.status}).`));
  }
}

export async function modifierMotDePasse(motDePasseActuel: string, nouveauMotDePasse: string): Promise<void> {
  const res = await requete(ROUTE_MODIFIER_MOT_DE_PASSE, {
    method: 'PATCH',
    body: JSON.stringify({ currentPassword: motDePasseActuel, newPassword: nouveauMotDePasse }),
  });

  if (res.status === 401) throw new NonConnecteError();
  if (!res.ok) {
    throw new Error(await lireMessage(res, `Impossible de modifier le mot de passe (erreur ${res.status}).`));
  }
}

export async function changerA2F(activer: boolean): Promise<void> {
  const res = await requete(ROUTE_A2F, {
    method: 'PATCH',
    body: JSON.stringify({ enabled: activer }),
  });

  if (res.status === 401) throw new NonConnecteError();
  if (!res.ok) {
    throw new Error(await lireMessage(res, `Impossible de modifier l'A2F (erreur ${res.status}).`));
  }
}