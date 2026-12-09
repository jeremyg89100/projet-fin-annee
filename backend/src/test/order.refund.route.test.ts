import express from 'express';
import request from 'supertest';
import { beforeEach, describe, expect, it, vi } from 'vitest';

// Contrôleur de remboursement : validation des entrées et traduction des erreurs en codes HTTP.
const h = vi.hoisted(() => {
  class StripeServiceError extends Error {
    statusCode: number;
    constructor(message: string, statusCode: number) {
      super(message);
      this.statusCode = statusCode;
    }
  }
  return { StripeServiceError, refundOrderPayment: vi.fn() };
});

vi.mock('../stripe/stripe.service.js', () => ({
  StripeServiceError: h.StripeServiceError,
  refundOrderPayment: h.refundOrderPayment,
  createCheckoutSessionForOrder: vi.fn(),
}));
vi.mock('../order/order.service.js', () => ({ OrderService: class {} }));

import { errorMiddleware } from '../middlewares/error.middleware.js';
import { OrderController } from '../order/order.controller.js';

const app = express();
app.use(express.json());
app.post('/orders/:orderId/refund', OrderController.refundOrder);
app.use(errorMiddleware);

const ID = '3f2b8c1e-5d4a-4b6c-9e7f-1a2b3c4d5e6f';

beforeEach(() => {
  vi.resetAllMocks();
});

describe('POST /orders/:orderId/refund', () => {
  it('200 : le stock est remis par défaut', async () => {
    h.refundOrderPayment.mockResolvedValue({ id: ID, status: 'REFUNDED' });

    const res = await request(app).post(`/orders/${ID}/refund`).send({});

    expect(res.status).toBe(200);
    expect(res.body.order.status).toBe('REFUNDED');
    expect(h.refundOrderPayment).toHaveBeenCalledWith(ID, true);
  });

  it('transmet restoreStock=false quand l’admin le demande', async () => {
    h.refundOrderPayment.mockResolvedValue({ id: ID, status: 'REFUNDED' });

    await request(app).post(`/orders/${ID}/refund`).send({ restoreStock: false });

    expect(h.refundOrderPayment).toHaveBeenCalledWith(ID, false);
  });

  it('409 avec un message clair quand le remboursement est impossible', async () => {
    h.refundOrderPayment.mockRejectedValue(new h.StripeServiceError('Seule une commande payée peut être remboursée', 409));

    const res = await request(app).post(`/orders/${ID}/refund`).send({});

    expect(res.status).toBe(409);
    expect(res.body.error).toContain('commande payée');
  });

  it('400 : identifiant qui n’est pas un UUID, Stripe n’est pas appelé', async () => {
    const res = await request(app).post('/orders/pas-un-uuid/refund').send({});

    expect(res.status).toBe(400);
    expect(h.refundOrderPayment).not.toHaveBeenCalled();
  });
});
