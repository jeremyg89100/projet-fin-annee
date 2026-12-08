import { beforeEach, describe, expect, it, vi } from 'vitest';

// Remboursement : Stripe, base de données et logs sont mockés. On vérifie la LOGIQUE :
// ordre des opérations, idempotence, et qu'un échec ne laisse jamais un état à moitié fait.
const h = vi.hoisted(() => ({
  refundsCreate: vi.fn(),
  constructEvent: vi.fn(),
  findOrder: vi.fn(),
  tx: {
    order: { findUnique: vi.fn(), update: vi.fn() },
    product: { update: vi.fn(), findUnique: vi.fn() },
  },
}));

vi.mock('stripe', () => ({
  default: class {
    refunds = { create: h.refundsCreate };
    webhooks = { constructEvent: h.constructEvent };
    checkout = { sessions: { retrieve: vi.fn() } };
  },
}));

vi.mock('../lib/prisma.js', () => ({
  prisma: {
    order: { findUnique: h.findOrder },
    $transaction: (callback: (tx: typeof h.tx) => unknown) => callback(h.tx),
  },
}));

vi.mock('../logs/publicLog.service.js', () => ({
  logProductPurchase: vi.fn(),
  logPriceIncrease: vi.fn(),
}));

import { handleStripeWebhook, refundOrderPayment, StripeServiceError } from '../stripe/stripe.service.js';

const items = [
  { productId: 'p1', quantity: 2 },
  { productId: null, quantity: 1 }, // produit supprimé depuis : rien à remettre en stock
];
const paidWithPayment = { id: 'o1', status: 'PAID', stripePaymentIntentId: 'pi_1' };

beforeEach(() => {
  vi.resetAllMocks();
  vi.stubEnv('STRIPE_SECRET_KEY', 'sk_test_x');
  vi.stubEnv('STRIPE_WEBHOOK_SECRET', 'whsec_x');
  h.refundsCreate.mockResolvedValue({ id: 're_1' });
  h.findOrder.mockResolvedValue(paidWithPayment);
  h.tx.order.findUnique.mockResolvedValue({ id: 'o1', status: 'PAID', items });
  h.tx.order.update.mockResolvedValue({ id: 'o1', status: 'REFUNDED' });
});

describe('refundOrderPayment : cas refusés (rien ne doit bouger)', () => {
  it('404 : commande inconnue', async () => {
    h.findOrder.mockResolvedValue(null);

    await expect(refundOrderPayment('o1', true)).rejects.toMatchObject({ statusCode: 404 });
    expect(h.refundsCreate).not.toHaveBeenCalled();
  });

  it.each(['PENDING', 'CANCELLED', 'PAYMENT_FAILED'])('409 : commande %s (jamais payée)', async (status) => {
    h.findOrder.mockResolvedValue({ ...paidWithPayment, status });

    await expect(refundOrderPayment('o1', true)).rejects.toMatchObject({ statusCode: 409 });
    expect(h.refundsCreate).not.toHaveBeenCalled();
    expect(h.tx.order.update).not.toHaveBeenCalled();
  });

  it('409 : commande payée mais sans identifiant de paiement Stripe', async () => {
    h.findOrder.mockResolvedValue({ ...paidWithPayment, stripePaymentIntentId: null });

    await expect(refundOrderPayment('o1', true)).rejects.toMatchObject({ statusCode: 409 });
    expect(h.refundsCreate).not.toHaveBeenCalled();
    expect(h.tx.order.update).not.toHaveBeenCalled();
  });

  it('déjà remboursée : ni nouvel appel Stripe, ni stock remis une 2e fois', async () => {
    h.findOrder.mockResolvedValue({ ...paidWithPayment, status: 'REFUNDED' });
    h.tx.order.findUnique.mockResolvedValue({ id: 'o1', status: 'REFUNDED', items });

    await expect(refundOrderPayment('o1', true)).resolves.toMatchObject({ status: 'REFUNDED' });
    expect(h.refundsCreate).not.toHaveBeenCalled();
    expect(h.tx.product.update).not.toHaveBeenCalled();
  });
});

describe('refundOrderPayment : remboursement', () => {
  it('rembourse Stripe PUIS met à jour la base, avec une clé d’idempotence par commande', async () => {
    await refundOrderPayment('o1', true);

    expect(h.refundsCreate).toHaveBeenCalledWith(
      { payment_intent: 'pi_1', metadata: { orderId: 'o1' } },
      { idempotencyKey: 'refund-order-o1' },
    );
    // Stripe est appelé avant l'écriture en base
    expect(h.refundsCreate.mock.invocationCallOrder[0]!).toBeLessThan(
      h.tx.order.update.mock.invocationCallOrder[0]!,
    );
    // Garde anti double-clic : seul un statut PAID peut passer à REFUNDED
    expect(h.tx.order.update).toHaveBeenCalledWith({
      where: { id: 'o1', status: 'PAID' },
      data: { status: 'REFUNDED' },
    });
  });

  it('remet le stock (et ignore les lignes dont le produit n’existe plus)', async () => {
    await refundOrderPayment('o1', true);

    expect(h.tx.product.update).toHaveBeenCalledTimes(1);
    expect(h.tx.product.update).toHaveBeenCalledWith({
      where: { id: 'p1' },
      data: { stockQuantity: { increment: 2 }, purchasesCount: { decrement: 2 } },
    });
  });

  it('restoreStock=false : rembourse mais ne touche pas au stock', async () => {
    await refundOrderPayment('o1', false);

    expect(h.refundsCreate).toHaveBeenCalledTimes(1);
    expect(h.tx.product.update).not.toHaveBeenCalled();
    expect(h.tx.order.update).toHaveBeenCalledTimes(1);
  });
});

describe('refundOrderPayment : pannes', () => {
  it('502 si Stripe refuse : statut et stock inchangés', async () => {
    h.refundsCreate.mockRejectedValue(new Error('Your account has insufficient funds'));

    const error = await refundOrderPayment('o1', true).catch((e) => e);

    expect(error).toBeInstanceOf(StripeServiceError);
    expect(error.statusCode).toBe(502);
    expect(error.message).toContain('insufficient funds');
    expect(h.tx.order.update).not.toHaveBeenCalled();
    expect(h.tx.product.update).not.toHaveBeenCalled();
  });

  it('déjà remboursé côté Stripe (tableau de bord) : on aligne la base sans erreur', async () => {
    h.refundsCreate.mockRejectedValue(Object.assign(new Error('already refunded'), { code: 'charge_already_refunded' }));

    await expect(refundOrderPayment('o1', true)).resolves.toMatchObject({ status: 'REFUNDED' });
    expect(h.tx.order.update).toHaveBeenCalledTimes(1);
  });

  it('base en panne après Stripe : on peut réessayer, avec la MÊME clé (pas de double remboursement)', async () => {
    h.tx.order.update.mockRejectedValueOnce(new Error('db down'));

    await expect(refundOrderPayment('o1', true)).rejects.toThrow('db down');
    await expect(refundOrderPayment('o1', true)).resolves.toMatchObject({ status: 'REFUNDED' });

    const keys = h.refundsCreate.mock.calls.map((call) => call[1].idempotencyKey);
    expect(keys).toEqual(['refund-order-o1', 'refund-order-o1']);
  });
});

describe('enregistrement de l’identifiant de paiement (sans lui, pas de remboursement possible)', () => {
  const pendingOrder = { id: 'o1', status: 'PENDING', items: [], user: { firstName: 'Ana', lastName: 'Test' } };
  const completed = (paymentIntent: unknown) => ({
    type: 'checkout.session.completed',
    data: { object: { metadata: { orderId: 'o1' }, payment_intent: paymentIntent } },
  });

  beforeEach(() => {
    h.tx.order.findUnique.mockResolvedValue(pendingOrder);
    h.tx.order.update.mockResolvedValue({ id: 'o1', status: 'PAID' });
  });

  it.each([
    ['un identifiant', 'pi_9', 'pi_9'],
    ['un objet déplié', { id: 'pi_obj' }, 'pi_obj'],
  ])('webhook "paiement réussi" avec %s : il est conservé', async (_label, paymentIntent, expected) => {
    h.constructEvent.mockReturnValue(completed(paymentIntent));

    await handleStripeWebhook(Buffer.from('{}'), 'sig');

    expect(h.tx.order.update).toHaveBeenCalledWith({
      where: { id: 'o1' },
      data: { status: 'PAID', stripePaymentIntentId: expected },
    });
  });

  it('sans payment_intent : la commande passe quand même en PAID (sans identifiant)', async () => {
    h.constructEvent.mockReturnValue(completed(null));

    await handleStripeWebhook(Buffer.from('{}'), 'sig');

    expect(h.tx.order.update).toHaveBeenCalledWith({
      where: { id: 'o1' },
      data: { status: 'PAID' },
    });
  });
});
