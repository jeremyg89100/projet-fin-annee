import { API_BASE_URL } from './apiConfig';

const ROUTE_DASHBOARD = '/dashboard';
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

export async function getDashboard(): Promise<Profil> {
  const res = await requete(ROUTE_DASHBOARD, { method: 'GET' });
  const data = await res.json().catch(() => ({}));
  const utilisateur = data.user ?? data.data?.user ?? data.data ?? data;

  if (res.status === 401) throw new NonConnecteError();
  if (res.status === 403 || utilisateur.isVerified === false) throw new NonVerifieError(utilisateur.email);
  if (!res.ok) throw new Error(data.message ?? `Impossible de charger ton compte (erreur ${res.status}).`);

  return {
    nom: utilisateur.nom ?? utilisateur.lastName ?? '',
    prenom: utilisateur.prenom ?? utilisateur.firstName ?? '',
    email: utilisateur.email ?? '',
    a2fActive: Boolean(utilisateur.twoFactorEnabled ?? utilisateur.is2faEnabled ?? utilisateur.a2fActive ?? false),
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