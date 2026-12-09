import type { Hono } from 'hono';
import { requestHash } from '../../src/lib/idempotency.ts';
import { grantCourseEnrollmentsForOrder } from '../../src/modules/lms/service.ts';
import { cartItems } from '../../src/modules/shop/public.ts';
import { confirmManualPayment, createCheckout } from '../../src/modules/shop/service.ts';
import { consumeRateLimit, isSameOrigin, rateLimitKey, readUserSession } from '../../src/security.ts';
import type { AppEnv } from '../../src/types.ts';

const api = '/api/cms/v1/demo';
type Db = AppEnv['Bindings']['DB'];

// The preview only sells course access: active course products whose courses are all published,
// so a checkout can never enrol a visitor in a draft or archived course.
async function coursesForSale(db: Db, productIds: string[]) {
  const ids = [...new Set(productIds)].slice(0, 50);
  if (!ids.length) return new Set<string>();
  const { results } = await db.prepare(`SELECT DISTINCT p.id FROM products p JOIN course_products cp ON cp.product_id=p.id
    JOIN courses c ON c.id=cp.course_id AND c.status='published'
    WHERE p.status='active' AND p.catalog_type='vod' AND p.id IN (${ids.map(() => '?').join(',')})
      AND NOT EXISTS(SELECT 1 FROM course_products x JOIN courses y ON y.id=x.course_id WHERE x.product_id=p.id AND y.status<>'published')`).bind(...ids).all<{ id: string }>();
  return new Set(results.map(row => row.id));
}
const owner = (userId: string) => ({ userId, guestHash: null, actorId: userId });

export function registerDemoCommerce(app: Hono<AppEnv>) {
  app.get(`${api}/offers/:slug`, async c => {
    const modules = c.get('enabledModuleIds');
    if (c.env.JORIPLMS_SAMPLE_PREVIEW !== '1' || !modules.has('shop') || !modules.has('lms')) return c.notFound();
    const { results } = await c.env.DB.prepare(`SELECT c.slug,c.title,c.instructor,COALESCE(v.duration_days,c.duration_days) AS duration_days,
      (SELECT COUNT(*) FROM lessons l WHERE l.course_id=c.id AND l.status='published' AND l.archived=0) AS lesson_count
      FROM products p JOIN course_products cp ON cp.product_id=p.id JOIN courses c ON c.id=cp.course_id
      JOIN product_vod_details v ON v.product_id=p.id
      WHERE p.slug=? AND p.status='active' AND c.status='published' ORDER BY c.title,c.id`).bind(c.req.param('slug')).all();
    return c.json({ data: results });
  });

  app.use(`${api}/*`, async (c, next) => {
    c.header('Cache-Control', 'private, no-store');
    if (c.env.JORIPLMS_SAMPLE_PREVIEW !== '1' || !c.get('enabledModuleIds').has('shop')) return c.notFound();
    const actor = await readUserSession(c);
    if (!actor || !c.get('samplePreview')) return c.json({ error: 'login_required' }, 401);
    c.set('userActor', actor);
    await next();
  });

  app.get(`${api}/cart`, async c => {
    const items = await cartItems(c.env.DB, owner(c.get('userActor').id));
    const sellable = await coursesForSale(c.env.DB, items.map(item => item.product_id));
    return c.json({ data: items.filter(item => sellable.has(item.product_id)) });
  });

  app.get(`${api}/orders`, async c => {
    const { results } = await c.env.DB.prepare(`SELECT o.id,o.order_number,o.total_amount,o.workflow_status,o.created_at,
      (SELECT group_concat(i.product_name, ' · ') FROM order_items i WHERE i.order_id=o.id) AS products
      FROM orders o WHERE o.user_id=? ORDER BY o.created_at DESC,o.id LIMIT 50`)
      .bind(c.get('userActor').id).all();
    return c.json({ data: results });
  });

  app.get(`${api}/orders/:id`, async c => {
    const order = await c.env.DB.prepare(`SELECT id,order_number,total_amount,workflow_status,created_at
      FROM orders WHERE id=? AND user_id=?`).bind(c.req.param('id'), c.get('userActor').id).first();
    if (!order) return c.notFound();
    const { results } = await c.env.DB.prepare(
      'SELECT product_name,unit_price,quantity FROM order_items WHERE order_id=? ORDER BY id',
    ).bind(c.req.param('id')).all();
    return c.json({ data: { ...order, items: results } });
  });

  app.post('/cart/items', async (c, next) => {
    if (c.env.JORIPLMS_SAMPLE_PREVIEW !== '1') return next();
    if (!c.get('enabledModuleIds').has('shop')) return c.notFound();
    if (!isSameOrigin(c)) return c.text('요청 출처를 확인해 주세요.', 403);
    const actor = await readUserSession(c);
    if (!actor) return c.redirect('/demo?next=%2Fshop', 303);
    if (!c.get('samplePreview')) return c.text('체험 수강 세션이 필요합니다.', 403);
    const body = await c.req.parseBody();
    const productId = String(body.productId ?? '');
    if (!(await coursesForSale(c.env.DB, [productId])).has(productId) || String(body.quantity) !== '1' || body.variantId)
      return c.redirect('/cart?error=unavailable', 303);
    const existing = await c.env.DB.prepare(`SELECT 1 FROM cart_items ci JOIN carts c ON c.id=ci.cart_id
      WHERE c.user_id=? AND ci.product_id=?`).bind(actor.id, productId).first();
    return existing ? c.redirect('/cart', 303) : next();
  });

  app.post('/shop/checkout', async (c, next) => {
    if (c.env.JORIPLMS_SAMPLE_PREVIEW !== '1') return next();
    if (!c.get('enabledModuleIds').has('shop')) return c.notFound();
    if (!isSameOrigin(c)) return c.text('요청 출처를 확인해 주세요.', 403);
    const actor = await readUserSession(c);
    if (!actor) return c.redirect('/demo?next=%2Fcart', 303);
    if (!c.get('samplePreview')) return c.text('체험 수강 세션이 필요합니다.', 403);
    const db = c.env.DB;
    if (!await consumeRateLimit(db, await rateLimitKey(c, 'preview-checkout'), 15, 15 * 60_000))
      return c.redirect('/cart?error=limit', 303);
    const current = await cartItems(db, owner(actor.id));
    if (!current.length) return c.redirect('/account/orders', 303);
    const sellable = await coursesForSale(db, current.map(item => item.product_id));
    if (current.some(item => !sellable.has(item.product_id) || item.variant_id || item.quantity !== 1))
      return c.redirect('/cart?error=unavailable', 303);

    // A retry of the same cart reuses its order even if payment was already confirmed.
    const idempotencyKey = await requestHash(current.map(item => item.id).sort());
    const result = await createCheckout(c.env, actor.id, {
      items: current.map(item => ({ productId: item.product_id, quantity: item.quantity })),
      paymentProvider: 'manual',
      customer: { name: '수강생', phone: '0000000000', postalCode: '', address: '', addressDetail: '' },
    }, idempotencyKey, undefined, { previewPayment: true });
    const orderId = (result.body as { orderId?: string }).orderId;
    if (result.status !== 201 || !orderId) return c.redirect('/cart?error=checkout', 303);
    const payment = await confirmManualPayment(c.env, orderId, actor.id);
    if (payment.status !== 200) return c.redirect('/cart?error=checkout', 303);
    await grantCourseEnrollmentsForOrder(db, orderId, `preview-order:${orderId}`);
    await db.batch(current.map(item => db.prepare(`DELETE FROM cart_items WHERE id=?
      AND cart_id=(SELECT id FROM carts WHERE user_id=?)`).bind(item.id, actor.id)));
    return c.redirect(`/account/orders/${orderId}`, 303);
  });
}
