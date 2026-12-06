import ordersMock from '../mocks/orders.json';
import type { Order } from '../types/order';
import { wait } from '../utils/wait';

/** Format des commandes de test (clés en français, comme le futur backend). */
interface OrderMock {
  id: number;
  produits: { id: number | string; nom: string; quantite: number; prix: number }[];
  total: number;
  moyenPaiement: string;
  codePromo?: string | null;
  client: { prenom: string; nom: string };
  createdAt: string;
}

function toOrder(data: OrderMock): Order {
  return {
    id: data.id,
    items: data.produits.map((item) => ({ id: item.id, name: item.nom, quantity: item.quantite, price: item.prix })),
    total: data.total,
    paymentMethod: data.moyenPaiement,
    promoCode: data.codePromo || null,
    customer: { firstName: data.client.prenom, lastName: data.client.nom },
    createdAt: data.createdAt,
  };
}

/** Simulé tant qu'aucune route de commandes n'existe côté backend. */
export async function getOrder(orderId: number): Promise<Order> {
  await wait(300);
  const order = (ordersMock as OrderMock[]).find((item) => item.id === orderId);
  if (!order) throw new Error('Commande introuvable.');
  return toOrder(order);
}
