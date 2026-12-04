import { API_BASE_URL } from "./apiConfig";
import { authHeaders, clearToken } from "./session";

const ROUTE_ME = "/users/me";
const ROUTE_PASSWORD = "/users/me/password";
const ROUTE_2FA = "/users/me/2fa";

export type Profil = {
  nom: string;
  prenom: string;
  email: string;
  a2fActive: boolean;
};

export class NonConnecteError extends Error {
  constructor() {
    super("Tu dois être connecté pour accéder à cette page.");
    this.name = "NonConnecteError";
  }
}

export class NonVerifieError extends Error {
  email?: string;

  constructor(email?: string) {
    super("Ton compte n'est pas encore vérifié.");
    this.name = "NonVerifieError";
    this.email = email;
  }
}

async function requete(
  chemin: string,
  options: RequestInit = {},
): Promise<Response> {
  try {
    const res = await fetch(`${API_BASE_URL}${chemin}`, {
      ...options,
      headers: {
        "Content-Type": "application/json",
        ...authHeaders(),
        ...options.headers,
      },
    });

    if (res.status === 401) {
      clearToken();
    }
    return res;
  } catch {
    throw new Error("Impossible de joindre le serveur, réessaie plus tard.");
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
  const res = await requete(ROUTE_ME, { method: "GET" });

  if (res.status === 401) throw new NonConnecteError();

  const user = await res.json().catch(() => ({}));

  if (!res.ok) {
    throw new Error(
      user.message ??
        user.error ??
        `Impossible de charger ton compte (erreur ${res.status}).`,
    );
  }

  if (user.isEmailVerified === false) {
    throw new NonVerifieError(user.email);
  }

  return {
    nom: user.lastName ?? user.nom ?? "",
    prenom: user.firstName ?? user.prenom ?? "",
    email: user.email ?? "",
    a2fActive: Boolean(user.is2FA ?? user.is2fa),
  };
}

export async function modifierEmail(email: string): Promise<void> {
  const res = await requete(ROUTE_ME, {
    method: "PATCH",
    body: JSON.stringify({ email }),
  });

  if (res.status === 401) throw new NonConnecteError();
  if (!res.ok) {
    throw new Error(
      await lireMessage(
        res,
        `Impossible de modifier l'adresse mail (erreur ${res.status}).`,
      ),
    );
  }
}

export async function modifierMotDePasse(
  oldPassword: string,
  newPassword: string,
): Promise<void> {
  const res = await requete(ROUTE_PASSWORD, {
    method: "PATCH",
    body: JSON.stringify({ oldPassword, newPassword }),
  });

  if (res.status === 401) throw new NonConnecteError();
  if (!res.ok) {
    throw new Error(
      await lireMessage(
        res,
        `Impossible de modifier le mot de passe (erreur ${res.status}).`,
      ),
    );
  }
}

export async function changerA2F(
  password: string,
): Promise<{ is2FA: boolean }> {
  const res = await requete(ROUTE_2FA, {
    method: "PATCH",
    body: JSON.stringify({ password }),
  });

  if (res.status === 401) throw new NonConnecteError();
  if (!res.ok) {
    throw new Error(
      await lireMessage(
        res,
        `Impossible de modifier l'A2F (erreur ${res.status}).`,
      ),
    );
  }

  const data = await res.json();
  return { is2FA: data.is2FA };
}
