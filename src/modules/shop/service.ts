import { completeIdempotency, claimIdempotency, releaseIdempotency, requestHash, validIdempotencyKey } from '../../lib/idempotency.ts';
import { outboxStatement } from '../../platform/outbox.ts';
import { encryptJson, hashOpaqueToken, randomHex } from '../../security.ts';
import type { AppEnv } from '../../types.ts';
import { canTransitionOrder, legacyOrderStatus, normalizeCheckoutItems, orderStatusAfterRefund, orderTotals, type OrderStatus, validRefundAmount } from './domain.ts';
import { paymentProvider } from './payment.ts';
import { ensureShopDatabaseInvariants } from './schema.ts';
import { readShopSettings } from './settings.ts';

type Bindings = AppEnv['Bindings'];

type Product = {
  id: string;
  sku: string | null;
  slug: string;
  name: string;
  price: number;
  stock_quantity: number;
  reserved_quantity: number;
  status: string;
};

type OrderPayment = {
  order_id: string;
  order_number: string;
  workflow_status: OrderStatus;
  total_amount: number;
  payment_id: string;
  provider: string;
  provider_payment_id: string;
  payment_status: string;
  refunded_amount: number;
  refund_pending_amount: number;
};

export type CheckoutInput = {
  items: Array<{ productId: string; quantity: number }>;
  customer: { name: string; phone: string; postalCode: string; address: string; addressDetail: string };
};

function checkoutInput(value: CheckoutInput) {
  const items = normalizeCheckoutItems(Array.isArray(value.items) ? value.items : []);
  const customer = value.customer;
  if (!items) return null;
  if (!customer || typeof customer !== 'object') return null;
  const name = String(customer.name || '').trim();
  const phone = String(customer.phone || '').trim();
  const postalCode = String(customer.postalCode || '').trim();
  const address = String(customer.address || '').trim();
  const addressDetail = String(customer.addressDetail || '').trim();
  if (name.length < 2 || name.length > 80 || phone.length < 8 || phone.length > 30) return null;
  if (!postalCode || postalCode.length > 20 || !address || address.length > 250 || addressDetail.length > 250) return null;
  return { items, customer: { name, phone, postalCode, address, addressDetail } };
}

function orderNumber(now: number) {
  const date = new Date(now).toISOString().slice(0, 10).replaceAll('-', '');
  return `ORD-${date}-${randomHex(4).toUpperCase()}`;
}

function isStockError(error: unknown) {
  return error instanceof Error && /insufficient_stock|stock_below_reserved/i.test(error.message);
}

export async function createCheckout(
  env: Bindings,
  userId: string,
  rawInput: CheckoutInput,
  idempotencyKey: string,
) {
  await ensureShopDatabaseInvariants(env.DB);
  const input = checkoutInput(rawInput);
  if (!input) return { status: 400, body: { error: 'invalid_input', message: '주문 정보를 확인해 주세요.' } };
  if (!validIdempotencyKey(idempotencyKey)) return { status: 400, body: { error: 'invalid_idempotency_key' } };
  const scope = `checkout:${userId}`;
  const hash = await requestHash(input);
  const claim = await claimIdempotency(env.DB, scope, idempotencyKey, hash);
  if (claim.kind === 'replay') return { status: claim.status, body: claim.body };
  if (claim.kind === 'conflict') return { status: 409, body: { error: 'idempotency_conflict' } };
  if (claim.kind === 'in_progress') return { status: 409, body: { error: 'request_in_progress' } };

  try {
    const placeholders = input.items.map(() => '?').join(',');
    const { results: products } = await env.DB.prepare(
      `SELECT id,sku,slug,name,price,stock_quantity,reserved_quantity,status FROM products WHERE id IN (${placeholders})`,
    ).bind(...input.items.map((item) => item.productId)).all<Product>();
    const productsById = new Map(products.map((product) => [product.id, product]));
    if (products.length !== input.items.length || products.some((product) => product.status !== 'active')) {
      const result = { error: 'product_unavailable', message: '현재 구매할 수 없는 상품입니다.' };
      await completeIdempotency(env.DB, scope, idempotencyKey, 409, result);
      return { status: 409, body: result };
    }
    const pricedItems = input.items.map((item) => {
      const product = productsById.get(item.productId)!;
      return { ...item, product, unitPrice: product.price };
    });
    if (pricedItems.some((item) => item.quantity > item.product.stock_quantity - item.product.reserved_quantity)) {
      const result = { error: 'insufficient_stock', message: '재고가 부족한 상품이 있습니다.' };
      await completeIdempotency(env.DB, scope, idempotencyKey, 409, result);
      return { status: 409, body: result };
    }
    const now = Date.now();
    const orderId = randomHex(16);
    const paymentId = randomHex(16);
    const expiresAt = now + 15 * 60_000;
    const shopSettings = await readShopSettings(env.DB);
    const totals = orderTotals(pricedItems, shopSettings.shippingFee, shopSettings.freeShippingThreshold);
    const number = orderNumber(now);
    const intent = await paymentProvider(shopSettings.paymentProvider).createIntent({
      orderId,
      orderNumber: number,
      amount: totals.total,
      currency: 'KRW',
    });
    const snapshot = await encryptJson(input.customer, env.DATA_ENCRYPTION_KEY);
    await env.DB.batch([
      env.DB.prepare(
        `INSERT INTO orders(id,order_number,user_id,status,workflow_status,subtotal_amount,shipping_amount,discount_amount,total_amount,currency,
         customer_snapshot_cipher,reservation_expires_at,created_at,updated_at)
         VALUES(?,?,?,'pending','pending_payment',?,?,?,?,'KRW',?,?,?,?)`,
      ).bind(orderId, number, userId, totals.subtotal, totals.shipping, totals.discount, totals.total, snapshot, expiresAt, now, now),
      ...pricedItems.map((item) => env.DB.prepare(
        `INSERT INTO order_items(id,order_id,product_id,product_sku,product_name,unit_price,quantity)
         VALUES(?,?,?,?,?,?,?)`,
      ).bind(randomHex(16), orderId, item.product.id, item.product.sku, item.product.name, item.product.price, item.quantity)),
      env.DB.prepare(
        `INSERT INTO payments(id,order_id,provider,provider_payment_id,status,amount,created_at,updated_at)
         VALUES(?,?,?,?, 'requested',?,?,?)`,
      ).bind(paymentId, orderId, intent.provider, intent.providerPaymentId, totals.total, now, now),
      ...pricedItems.map((item) => env.DB.prepare(
        `INSERT INTO inventory_reservations(id,order_id,product_id,quantity,status,expires_at,created_at,updated_at)
         VALUES(?,?,?,?,'active',?,?,?)`,
      ).bind(randomHex(16), orderId, item.product.id, item.quantity, expiresAt, now, now)),
      env.DB.prepare(
        `INSERT INTO order_status_history(id,order_id,previous_status,next_status,actor_type,actor_id,created_at)
         VALUES(?,?,NULL,'pending_payment','user',?,?)`,
      ).bind(randomHex(16), orderId, userId, now),
    ]);
    const body = {
      ok: true,
      orderId,
      provider: intent.provider,
      providerPaymentId: intent.providerPaymentId,
      checkoutUrl: intent.checkoutUrl,
      amount: totals.total,
      currency: 'KRW',
      expiresAt,
    };
    await completeIdempotency(env.DB, scope, idempotencyKey, 201, body);
    return { status: 201, body };
  } catch (error) {
    await releaseIdempotency(env.DB, scope, idempotencyKey);
    if (isStockError(error)) return { status: 409, body: { error: 'insufficient_stock', message: '재고가 부족합니다.' } };
    throw error;
  }
}

export async function expireReservations(db: D1Database, now = Date.now()) {
  await ensureShopDatabaseInvariants(db);
  const { results } = await db.prepare(
    `SELECT DISTINCT r.order_id FROM inventory_reservations r
     JOIN orders o ON o.id=r.order_id
     WHERE r.status='active' AND r.expires_at<=? AND o.workflow_status='pending_payment'
     ORDER BY r.expires_at LIMIT 100`,
  ).bind(now).all<{ order_id: string }>();
  for (const row of results) {
    await db.batch([
      db.prepare(`UPDATE inventory_reservations SET status='expired',updated_at=? WHERE order_id=? AND status='active'`).bind(now, row.order_id),
      db.prepare(`UPDATE orders SET status='cancelled',workflow_status='cancelled',cancelled_at=?,updated_at=? WHERE id=? AND workflow_status='pending_payment'`).bind(now, now, row.order_id),
      db.prepare(`UPDATE payments SET status='cancelled',updated_at=? WHERE order_id=? AND status='requested'`).bind(now, row.order_id),
      db.prepare(`INSERT INTO order_status_history(id,order_id,previous_status,next_status,reason,actor_type,created_at) VALUES(?,?,'pending_payment','cancelled','reservation_expired','system',?)`).bind(randomHex(16), row.order_id, now),
    ]);
  }
  return results.length;
}

export async function autoCompleteShippedOrders(db: D1Database, now = Date.now()) {
  const settings = await readShopSettings(db);
  const cutoff = now - settings.autoCompleteDays * 24 * 60 * 60_000;
  const { results } = await db.prepare(
    `SELECT o.id FROM orders o JOIN shipments s ON s.order_id=o.id
     WHERE o.workflow_status='shipped' AND s.status='shipped' AND s.shipped_at<=?
     ORDER BY s.shipped_at LIMIT 100`,
  ).bind(cutoff).all<{ id: string }>();
  for (const order of results) {
    await db.batch([
      db.prepare(`UPDATE orders SET status='completed',workflow_status='completed',completed_at=?,updated_at=? WHERE id=? AND workflow_status='shipped'`).bind(now, now, order.id),
      db.prepare(`UPDATE shipments SET status='delivered',delivered_at=?,updated_at=? WHERE order_id=? AND status='shipped'`).bind(now, now, order.id),
      db.prepare(`INSERT INTO order_status_history(id,order_id,previous_status,next_status,reason,actor_type,created_at) VALUES(?,?,'shipped','completed','auto_complete','system',?)`).bind(randomHex(16), order.id, now),
    ]);
  }
  return results.length;
}

async function paymentOrder(db: D1Database, provider: string, providerPaymentId: string) {
  return db.prepare(
    `SELECT o.id order_id,o.order_number,o.workflow_status,o.total_amount,
      p.id payment_id,p.provider,p.provider_payment_id,p.status payment_status,
      p.refunded_amount,p.refund_pending_amount
     FROM payments p JOIN orders o ON o.id=p.order_id
     WHERE p.provider=? AND p.provider_payment_id=?`,
  ).bind(provider, providerPaymentId).first<OrderPayment>();
}

async function recordRejectedEvent(db: D1Database, event: PaymentWebhook, payloadHash: string, reason: string) {
  try {
    await db.prepare(
      `INSERT INTO payment_events(id,provider,provider_event_id,provider_payment_id,event_type,amount,payload_hash,status,rejection_reason,created_at,processed_at)
       VALUES(?,?,?,?,?,?,?,'rejected',?,?,?)`,
    ).bind(randomHex(16), event.provider, event.eventId, event.paymentId, event.type, event.amount, payloadHash, reason, Date.now(), Date.now()).run();
  } catch (error) {
    if (!(error instanceof Error && /unique/i.test(error.message))) throw error;
  }
  return { status: 422, body: { error: reason } };
}

export type PaymentWebhook = {
  provider: string;
  eventId: string;
  paymentId: string;
  type: 'payment.paid' | 'payment.failed' | 'refund.completed' | 'refund.failed';
  amount: number;
  refundId?: string;
  providerRefundId?: string;
};

export async function verifyWebhookSignature(rawBody: string, signature: string, secret: string) {
  if (!secret || !/^[a-f0-9]{64}$/i.test(signature)) return false;
  const expected = await hashOpaqueToken(rawBody, secret);
  let difference = expected.length ^ signature.length;
  for (let index = 0; index < expected.length && index < signature.length; index += 1) {
    difference |= expected.charCodeAt(index) ^ signature.charCodeAt(index);
  }
  return difference === 0;
}

export async function processPaymentWebhook(env: Bindings, event: PaymentWebhook, rawBody: string) {
  await ensureShopDatabaseInvariants(env.DB);
  const eventTypes = new Set(['payment.paid', 'payment.failed', 'refund.completed', 'refund.failed']);
  if (!event || !event.provider || !event.eventId || !event.paymentId || !eventTypes.has(event.type)
    || !Number.isInteger(event.amount) || event.amount < 0) {
    return { status: 400, body: { error: 'invalid_event' } };
  }
  const payloadHash = await requestHash(JSON.parse(rawBody) as unknown);
  const existing = await env.DB.prepare(
    'SELECT status,rejection_reason FROM payment_events WHERE provider=? AND provider_event_id=?',
  ).bind(event.provider, event.eventId).first<{ status: string; rejection_reason: string | null }>();
  if (existing) return { status: 200, body: { ok: true, duplicate: true, eventStatus: existing.status } };

  const order = await paymentOrder(env.DB, event.provider, event.paymentId);
  if (!order) return recordRejectedEvent(env.DB, event, payloadHash, 'payment_not_found');
  const now = Date.now();

  if (event.type === 'payment.paid') {
    if (event.amount !== order.total_amount) return recordRejectedEvent(env.DB, event, payloadHash, 'amount_mismatch');
    if (order.workflow_status !== 'pending_payment' || order.payment_status !== 'requested') {
      return recordRejectedEvent(env.DB, event, payloadHash, 'invalid_payment_state');
    }
    try {
      await env.DB.batch([
        env.DB.prepare(`INSERT INTO payment_events(id,provider,provider_event_id,provider_payment_id,event_type,amount,payload_hash,status,created_at,processed_at) VALUES(?,?,?,?,?,?,?,'processed',?,?)`).bind(randomHex(16), event.provider, event.eventId, event.paymentId, event.type, event.amount, payloadHash, now, now),
        env.DB.prepare(`UPDATE payments SET status='paid',paid_at=?,updated_at=? WHERE id=? AND status='requested'`).bind(now, now, order.payment_id),
        env.DB.prepare(`UPDATE inventory_reservations SET status='consumed',updated_at=? WHERE order_id=? AND status='active'`).bind(now, order.order_id),
        env.DB.prepare(`UPDATE orders SET status='paid',workflow_status='paid',updated_at=? WHERE id=? AND workflow_status='pending_payment'`).bind(now, order.order_id),
        env.DB.prepare(`INSERT INTO inventory_movements(id,product_id,quantity_delta,reason,reference_type,reference_id,created_at) SELECT lower(hex(randomblob(16))),product_id,-quantity,'order_paid','order',order_id,? FROM inventory_reservations WHERE order_id=?`).bind(now, order.order_id),
        env.DB.prepare(`INSERT INTO order_status_history(id,order_id,previous_status,next_status,actor_type,actor_id,created_at) VALUES(?,?,'pending_payment','paid','payment',?,?)`).bind(randomHex(16), order.order_id, event.provider, now),
        outboxStatement(env.DB, { eventType: 'order.paid', aggregateType: 'order', aggregateId: order.order_id, payload: { orderId: order.order_id, orderNumber: order.order_number } }),
      ]);
      return { status: 200, body: { ok: true } };
    } catch (error) {
      if (error instanceof Error && /unique/i.test(error.message)) return { status: 200, body: { ok: true, duplicate: true } };
      throw error;
    }
  }

  if (event.type === 'payment.failed') {
    if (order.workflow_status !== 'pending_payment') return recordRejectedEvent(env.DB, event, payloadHash, 'invalid_payment_state');
    await env.DB.batch([
      env.DB.prepare(`INSERT INTO payment_events(id,provider,provider_event_id,provider_payment_id,event_type,amount,payload_hash,status,created_at,processed_at) VALUES(?,?,?,?,?,?,?,'processed',?,?)`).bind(randomHex(16), event.provider, event.eventId, event.paymentId, event.type, event.amount, payloadHash, now, now),
      env.DB.prepare(`UPDATE payments SET status='failed',failure_reason='provider_failed',updated_at=? WHERE id=? AND status='requested'`).bind(now, order.payment_id),
      env.DB.prepare(`UPDATE inventory_reservations SET status='released',updated_at=? WHERE order_id=? AND status='active'`).bind(now, order.order_id),
      env.DB.prepare(`UPDATE orders SET status='cancelled',workflow_status='cancelled',cancelled_at=?,updated_at=? WHERE id=?`).bind(now, now, order.order_id),
      env.DB.prepare(`INSERT INTO order_status_history(id,order_id,previous_status,next_status,reason,actor_type,actor_id,created_at) VALUES(?,?,'pending_payment','cancelled','payment_failed','payment',?,?)`).bind(randomHex(16), order.order_id, event.provider, now),
    ]);
    return { status: 200, body: { ok: true } };
  }

  if (!event.refundId) return recordRejectedEvent(env.DB, event, payloadHash, 'refund_not_found');
  const refund = await env.DB.prepare(
    `SELECT id,amount,status FROM refunds WHERE id=? AND payment_id=?`,
  ).bind(event.refundId, order.payment_id).first<{ id: string; amount: number; status: string }>();
  if (!refund || refund.status !== 'requested') return recordRejectedEvent(env.DB, event, payloadHash, 'invalid_refund_state');
  if (refund.amount !== event.amount) return recordRejectedEvent(env.DB, event, payloadHash, 'amount_mismatch');
  const refundStatus = event.type === 'refund.completed' ? 'completed' : 'failed';
  const refundedTotal = order.refunded_amount + (refundStatus === 'completed' ? refund.amount : 0);
  const nextStatus = orderStatusAfterRefund(order.workflow_status, order.total_amount, refundedTotal);
  await env.DB.batch([
    env.DB.prepare(`INSERT INTO payment_events(id,provider,provider_event_id,provider_payment_id,event_type,amount,payload_hash,status,created_at,processed_at) VALUES(?,?,?,?,?,?,?,'processed',?,?)`).bind(randomHex(16), event.provider, event.eventId, event.paymentId, event.type, event.amount, payloadHash, now, now),
    env.DB.prepare(`UPDATE refunds SET status=?,provider_refund_id=?,updated_at=?,completed_at=? WHERE id=? AND status='requested'`).bind(refundStatus, event.providerRefundId ?? null, now, refundStatus === 'completed' ? now : null, refund.id),
    ...(refundStatus === 'completed' ? [
      env.DB.prepare(`UPDATE orders SET status=?,workflow_status=?,updated_at=? WHERE id=?`).bind(legacyOrderStatus(nextStatus), nextStatus, now, order.order_id),
      env.DB.prepare(`INSERT INTO order_status_history(id,order_id,previous_status,next_status,reason,actor_type,actor_id,created_at) VALUES(?,?,?,?,?,'payment',?,?)`).bind(randomHex(16), order.order_id, order.workflow_status, nextStatus, 'refund_completed', event.provider, now),
      outboxStatement(env.DB, { eventType: 'order.refunded', aggregateType: 'order', aggregateId: order.order_id, payload: { orderId: order.order_id, refundId: refund.id, amount: refund.amount, full: nextStatus === 'refunded' } }),
    ] : []),
  ]);
  return { status: 200, body: { ok: true } };
}

export async function transitionOrder(
  db: D1Database,
  orderId: string,
  next: OrderStatus,
  actorId: string,
  shipment?: { carrier: string; trackingNumber: string },
) {
  await ensureShopDatabaseInvariants(db);
  const current = await db.prepare('SELECT workflow_status FROM orders WHERE id=?').bind(orderId).first<{ workflow_status: OrderStatus }>();
  if (!current) return { status: 404, body: { error: 'not_found' } };
  if (!canTransitionOrder(current.workflow_status, next) || !['preparing', 'shipped', 'completed', 'cancelled'].includes(next)) {
    return { status: 409, body: { error: 'invalid_transition' } };
  }
  if (next === 'shipped' && (!shipment?.carrier.trim() || !shipment.trackingNumber.trim())) {
    return { status: 400, body: { error: 'shipment_required' } };
  }
  const now = Date.now();
  const statements = [
    db.prepare(`UPDATE orders SET status=?,workflow_status=?,updated_at=?,cancelled_at=CASE WHEN ?='cancelled' THEN ? ELSE cancelled_at END,completed_at=CASE WHEN ?='completed' THEN ? ELSE completed_at END WHERE id=? AND workflow_status=?`).bind(legacyOrderStatus(next), next, now, next, now, next, now, orderId, current.workflow_status),
    db.prepare(`INSERT INTO order_status_history(id,order_id,previous_status,next_status,actor_type,actor_id,created_at) VALUES(?,?,?,?, 'admin',?,?)`).bind(randomHex(16), orderId, current.workflow_status, next, actorId, now),
  ];
  if (next === 'cancelled') {
    statements.push(db.prepare(`UPDATE inventory_reservations SET status='released',updated_at=? WHERE order_id=? AND status='active'`).bind(now, orderId));
    statements.push(db.prepare(`UPDATE payments SET status='cancelled',updated_at=? WHERE order_id=? AND status='requested'`).bind(now, orderId));
  }
  if (next === 'preparing') {
    statements.push(db.prepare(`INSERT INTO shipments(id,order_id,status,created_at,updated_at) VALUES(?,?,'preparing',?,?) ON CONFLICT(order_id) DO UPDATE SET status='preparing',updated_at=excluded.updated_at`).bind(randomHex(16), orderId, now, now));
  }
  if (next === 'shipped' && shipment) {
    statements.push(db.prepare(`INSERT INTO shipments(id,order_id,carrier,tracking_number,status,shipped_at,created_at,updated_at) VALUES(?,?,?,?, 'shipped',?,?,?) ON CONFLICT(order_id) DO UPDATE SET carrier=excluded.carrier,tracking_number=excluded.tracking_number,status='shipped',shipped_at=excluded.shipped_at,updated_at=excluded.updated_at`).bind(randomHex(16), orderId, shipment.carrier.trim(), shipment.trackingNumber.trim(), now, now, now));
  }
  if (next === 'completed') statements.push(db.prepare(`UPDATE shipments SET status='delivered',delivered_at=?,updated_at=? WHERE order_id=?`).bind(now, now, orderId));
  await db.batch(statements);
  return { status: 200, body: { ok: true } };
}

export async function requestRefund(env: Bindings, orderId: string, amount: number, reason: string, actorId: string) {
  const db = env.DB;
  await ensureShopDatabaseInvariants(db);
  const row = await db.prepare(
    `SELECT p.id payment_id,p.provider,p.provider_payment_id,p.amount,p.refunded_amount,p.refund_pending_amount,p.status,o.workflow_status
     FROM payments p JOIN orders o ON o.id=p.order_id WHERE o.id=? ORDER BY p.created_at DESC LIMIT 1`,
  ).bind(orderId).first<{ payment_id: string; provider: string; provider_payment_id: string; amount: number; refunded_amount: number; refund_pending_amount: number; status: string; workflow_status: OrderStatus }>();
  if (!row) return { status: 404, body: { error: 'not_found' } };
  if (row.status !== 'paid' || !validRefundAmount(row.amount, row.refunded_amount, row.refund_pending_amount, amount)) {
    return { status: 409, body: { error: 'invalid_refund_amount', message: '환불 가능 금액을 확인해 주세요.' } };
  }
  if (['shipped', 'completed'].includes(row.workflow_status) && reason.trim().length < 10) {
    return { status: 400, body: { error: 'return_policy_review_required', message: '배송 후 환불 사유와 반품 확인 내용을 10자 이상 입력해 주세요.' } };
  }
  if (reason.trim().length < 2 || reason.length > 500) return { status: 400, body: { error: 'invalid_reason' } };
  const id = randomHex(16);
  const now = Date.now();
  try {
    await db.batch([
      db.prepare(`INSERT INTO refunds(id,order_id,payment_id,amount,reason,status,requested_by,created_at,updated_at) VALUES(?,?,?,?,?,'requested',?,?,?)`).bind(id, orderId, row.payment_id, amount, reason.trim(), actorId, now, now),
      outboxStatement(db, { eventType: 'payment.refund_requested', aggregateType: 'refund', aggregateId: id, payload: { refundId: id, orderId, paymentId: row.payment_id, amount } }),
    ]);
    const providerResult = await paymentProvider(row.provider).requestRefund({
      paymentId: row.provider_payment_id,
      refundId: id,
      amount,
      reason: reason.trim(),
    });
    if (!providerResult.accepted) {
      await db.prepare(`UPDATE refunds SET status='failed',updated_at=? WHERE id=? AND status='requested'`).bind(Date.now(), id).run();
      return { status: 409, body: { error: 'refund_provider_rejected' } };
    }
    return { status: 201, body: { ok: true, id } };
  } catch (error) {
    if (error instanceof Error && /refund_exceeds_paid_amount/i.test(error.message)) return { status: 409, body: { error: 'invalid_refund_amount' } };
    throw error;
  }
}
