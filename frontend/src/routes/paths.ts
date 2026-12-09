/**
 * Toutes les URL du site au même endroit.
 * Les chemins restent en français : ce sont les adresses visibles par les utilisateurs
 * (et celles des liens envoyés par mail par le backend).
 */
export const PATHS = {
  home: "/",
  login: "/connexion",
  register: "/inscription",
  forgotPassword: "/mot-de-passe-oublie",
  resetPassword: "/reset-password",
  emailVerification: "/verification",
  emailVerificationLink: "/verify-2fa",
  twoFactor: "/code-a2f",
  account: "/compte",
  dashboard: "/dashboard",
  products: "/produits",
  product: "/produit/:productId",
  productEdit: "/produits/:productId/edit",
  cart: "/panier",
  orders: "/commandes",
  order: "/commande/:orderId",
  chat: "/chat",
  contact: "/contact",
  calendar: "/calendrier",
  privacy: "/confidentialite",
  editor: "/editeur",
  admin: "/admin",
  adminAddProduct: "/admin/produits/ajouter",
  adminUsers: "/admin/utilisateurs",
  adminOrders: "/admin/commandes",
  adminLogs: "/admin/logs",
  adminRequests: "/admin/requetes",
  adminRequest: "/admin/requetes/:requestId",
  adminLog: "/admin/logs/:logId",
  adminPromoCodes: "/admin/codes-promo",
  checkoutSuccess: "/checkout/success",
  checkoutCancel: "/checkout/cancel",
  polls: "/votes",
  adminCreatePoll: "/admin/votes/creer",
  pollDetail: "/votes/:pollId",
  pollResults: "/votes/:pollId/resultats",
} as const;

/** Anciennes adresses encore utilisées ailleurs, redirigées vers la page actuelle. */
export const LEGACY_PATHS = {
  emailVerification: "/verification-email",
  twoFactor: "/verification-2fa",
} as const;

export const productPath = (productId: string) =>
  `/produit/${encodeURIComponent(productId)}`;
export const productEditPath = (productId: string) =>
  `/produits/${encodeURIComponent(productId)}/edit`;
export const orderPath = (orderId: number | string) => `/commande/${orderId}`;
export const adminRequestPath = (requestId: number | string) =>
  `/admin/requetes/${requestId}`;

export const adminLogPath = (logId: number | string) => `/admin/logs/${logId}`;

export const pollPath = (pollId: string) =>
  `/votes/${encodeURIComponent(pollId)}`;

export const pollResultsPath = (pollId: string) =>
  `/votes/${encodeURIComponent(pollId)}/resultats`;