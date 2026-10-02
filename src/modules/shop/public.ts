import { Hono } from 'hono';
import { html } from 'hono/html';
import { randomHex, readUserSession } from '../../security.ts';
import { formatDate, layout } from '../../site.ts';
import type { AppEnv } from '../../types.ts';
import { processLmsOutbox } from '../lms/service.ts';
import { orderStatusLabels, orderTotals, type OrderStatus } from './domain.ts';
import { createCheckout, expireReservations, processPaymentWebhook, verifyWebhookSignature, type PaymentWebhook } from './service.ts';
import { readShopSettings, type ShopSettings } from './settings.ts';

type ProductRow = { id:string; sku:string|null; slug:string; name:string; description:string; price:number; stock_quantity:number; reserved_quantity:number; image_key:string|null };
type CartRow = ProductRow & { quantity:number };
type OrderRow = { id:string; order_number:string; workflow_status:OrderStatus; total_amount:number; created_at:number; item_count:number; first_product:string };
type OrderItemRow = { product_name:string; product_sku:string|null; quantity:number; unit_price:number };
const won = (value:number) => `${new Intl.NumberFormat('ko-KR').format(value)}원`;

function shopShell(title:string, body:ReturnType<typeof html>) {
  return layout(title, html`<section class="section shop-section"><div class="container">${body}</div></section>`, { active:'/shop' });
}

function productListPage(items:ProductRow[]) {
  return shopShell('상품', html`<div class="section-heading"><div><p class="eyebrow">상품 안내</p><h1>상품</h1></div><a class="button ghost small" href="/cart">장바구니</a></div>${items.length?html`<div class="shop-grid">${items.map(item=>html`<article class="panel product-card">${item.image_key?html`<a href=${`/shop/${item.slug}`}><img src=${`/media/${item.image_key}`} alt=""/></a>`:''}<div><h2><a href=${`/shop/${item.slug}`}>${item.name}</a></h2>${item.sku?html`<small>${item.sku}</small>`:''}<p>${item.description}</p><strong>${won(item.price)}</strong><small>${item.stock_quantity-item.reserved_quantity>0?'구매 가능':'품절'}</small></div></article>`)}</div>`:html`<div class="panel empty"><strong>판매 중인 상품이 없습니다.</strong></div>`}`);
}

function productPage(item:ProductRow, signedIn:boolean, message='') {
  const available=item.stock_quantity-item.reserved_quantity;
  return shopShell(item.name, html`<p class="account-links"><a href="/shop">상품 목록</a></p><div class="product-detail">${item.image_key?html`<img src=${`/media/${item.image_key}`} alt=""/>`:''}<section class="panel"><h1>${item.name}</h1>${item.sku?html`<p class="muted">SKU ${item.sku}</p>`:''}<p>${item.description}</p><strong class="product-price">${won(item.price)}</strong>${message?html`<p class="form-alert error">${message}</p>`:''}${available>0?html`<form method="post" action="/cart/items"><input type="hidden" name="productId" value=${item.id}/><div class="field"><label for="quantity">수량</label><input id="quantity" name="quantity" type="number" min="1" max=${String(Math.min(99,available))} value="1" required/></div><button class="button" type="submit">${signedIn?'장바구니에 담기':'로그인 후 장바구니에 담기'}</button></form>`:html`<p class="notice">현재 품절입니다.</p>`}</section></div>`);
}

function cartPage(items:CartRow[], settings:ShopSettings, message='') {
  const totals=orderTotals(items.map(item=>({productId:item.id,unitPrice:item.price,quantity:item.quantity})),settings.shippingFee,settings.freeShippingThreshold);
  return shopShell('장바구니', html`<div class="section-heading"><div><p class="eyebrow">구매 준비</p><h1>장바구니</h1></div>${items.length?html`<form method="post" action="/cart/clear"><button class="button ghost small" type="submit">전체 비우기</button></form>`:''}</div>${message?html`<p class="form-alert error">${message}</p>`:''}${items.length?html`<div class="checkout-layout"><section class="panel cart-summary"><h2>주문 상품</h2><div class="cart-item-list">${items.map(item=>html`<article class="cart-line"><div><strong>${item.name}</strong>${item.sku?html`<small>SKU ${item.sku}</small>`:''}<span>${won(item.price)}</span></div><form method="post" action="/cart/items/update"><input type="hidden" name="productId" value=${item.id}/><label class="skip" for=${`cart-${item.id}`}>${item.name} 수량</label><input id=${`cart-${item.id}`} name="quantity" type="number" min="1" max="99" value=${String(item.quantity)} required/><button class="button ghost small" type="submit">변경</button></form><form method="post" action="/cart/items/remove"><input type="hidden" name="productId" value=${item.id}/><button class="text-link" type="submit">삭제</button></form></article>`)}</div><dl class="contact-list cart-totals"><div><dt>상품 금액</dt><dd>${won(totals.subtotal)}</dd></div><div><dt>배송비</dt><dd>${totals.shipping?won(totals.shipping):'무료'}</dd></div><div><dt>결제 예정</dt><dd><strong>${won(totals.total)}</strong></dd></div></dl></section><form class="panel account-form" method="post" action="/shop/checkout"><h2>배송 정보</h2><input type="hidden" name="idempotencyKey" value=${randomHex(16)}/><div class="field-grid"><div class="field"><label for="order-name">받는 분</label><input id="order-name" name="name" maxlength="80" required/></div><div class="field"><label for="order-phone">연락처</label><input id="order-phone" name="phone" maxlength="30" required/></div><div class="field"><label for="postal-code">우편번호</label><input id="postal-code" name="postalCode" maxlength="20" required/></div><div class="field full"><label for="address">주소</label><input id="address" name="address" maxlength="250" required/></div><div class="field full"><label for="address-detail">상세주소</label><input id="address-detail" name="addressDetail" maxlength="250"/></div></div><p class="muted">주문 요청 후 15분 동안 재고가 확보됩니다. 결제 연결 전에는 주문만 생성됩니다.</p><button class="button" type="submit">${won(totals.total)} 주문 요청하기</button></form></div>`:html`<div class="panel empty"><strong>장바구니가 비어 있습니다.</strong><p><a href="/shop">상품 보기</a></p></div>`}`);
}

function ordersPage(items:OrderRow[]) {
  return shopShell('주문 내역', html`<div class="section-heading"><div><p class="eyebrow">구매 내역</p><h1>주문 내역</h1></div><a class="button ghost small" href="/shop">상품 보기</a></div>${items.length?html`<div class="order-list">${items.map(item=>html`<a class="panel order-card" href=${`/account/orders/${item.id}`}><div><strong>${item.order_number}</strong><span>${item.first_product}${item.item_count>1?` 외 ${item.item_count-1}건`:''}</span><small>${formatDate(item.created_at)}</small></div><div><span class="publish-state ${['paid','preparing','shipped','completed'].includes(item.workflow_status)?'on':'off'}">${orderStatusLabels[item.workflow_status]}</span><strong>${won(item.total_amount)}</strong></div></a>`)}</div>`:html`<div class="panel empty"><strong>주문 내역이 없습니다.</strong></div>`}`);
}

function orderDetailPage(order:OrderRow & { subtotal_amount:number;shipping_amount:number;discount_amount:number;payment_status:string;refunded_amount:number;carrier:string|null;tracking_number:string|null }, items:OrderItemRow[]) {
  return shopShell('주문 상세', html`<p class="account-links"><a href="/account/orders">주문 내역</a></p><section class="panel order-detail"><div class="panel-heading"><div><h1>${order.order_number}</h1><p>${formatDate(order.created_at)}</p></div><span class="publish-state ${['paid','preparing','shipped','completed'].includes(order.workflow_status)?'on':'off'}">${orderStatusLabels[order.workflow_status]}</span></div><div class="order-item-list">${items.map(item=>html`<div><strong>${item.product_name}</strong>${item.product_sku?html`<small>${item.product_sku}</small>`:''}<span>${won(item.unit_price)} × ${item.quantity}</span></div>`)}</div><dl class="contact-list"><div><dt>상품 금액</dt><dd>${won(order.subtotal_amount)}</dd></div><div><dt>배송비</dt><dd>${order.shipping_amount?won(order.shipping_amount):'무료'}</dd></div>${order.discount_amount?html`<div><dt>할인</dt><dd>-${won(order.discount_amount)}</dd></div>`:''}<div><dt>결제 금액</dt><dd><strong>${won(order.total_amount)}</strong></dd></div><div><dt>결제 상태</dt><dd>${order.payment_status}</dd></div>${order.refunded_amount?html`<div><dt>환불 완료</dt><dd>${won(order.refunded_amount)}</dd></div>`:''}${order.tracking_number?html`<div><dt>배송</dt><dd>${order.carrier} ${order.tracking_number}</dd></div>`:''}</dl></section>`);
}

async function cartItems(db:D1Database,userId:string) {
  const {results}=await db.prepare(`SELECT p.id,p.sku,p.slug,p.name,p.description,p.price,p.stock_quantity,p.reserved_quantity,p.image_key,ci.quantity FROM carts c JOIN cart_items ci ON ci.cart_id=c.id JOIN products p ON p.id=ci.product_id WHERE c.user_id=? ORDER BY ci.created_at`).bind(userId).all<CartRow>();
  return results;
}

function enabled(c:{get:(key:'enabledModuleIds')=>ReadonlySet<string>}) { return c.get('enabledModuleIds').has('shop'); }

export function registerShopPublicRoutes(app:Hono<AppEnv>) {
  const shopGate = async (c:Parameters<typeof readUserSession>[0],next:()=>Promise<void>)=>{if(!enabled(c))return c.notFound();await next();};
  app.use('/shop',shopGate);app.use('/shop/*',shopGate);app.use('/cart',shopGate);app.use('/cart/*',shopGate);app.use('/account/orders',shopGate);app.use('/account/orders/*',shopGate);app.use('/api/payments',shopGate);app.use('/api/payments/*',shopGate);
  app.get('/shop',async c=>{await expireReservations(c.env.DB);const{results}=await c.env.DB.prepare(`SELECT id,sku,slug,name,description,price,stock_quantity,reserved_quantity,image_key FROM products WHERE status='active' ORDER BY created_at DESC`).all<ProductRow>();return c.html(productListPage(results));});
  app.get('/shop/:slug',async c=>{const item=await c.env.DB.prepare(`SELECT id,sku,slug,name,description,price,stock_quantity,reserved_quantity,image_key FROM products WHERE slug=? AND status='active'`).bind(c.req.param('slug')).first<ProductRow>();if(!item)return c.notFound();return c.html(productPage(item,Boolean(await readUserSession(c))));});
  app.post('/cart/items',async c=>{
    const actor=await readUserSession(c);if(!actor)return c.redirect('/account/login');
    const body=await c.req.parseBody(),productId=String(body.productId||''),quantity=Number(body.quantity);
    const [product,current]=await Promise.all([
      c.env.DB.prepare(`SELECT id,sku,slug,name,description,price,stock_quantity,reserved_quantity,image_key FROM products WHERE id=? AND status='active'`).bind(productId).first<ProductRow>(),
      c.env.DB.prepare(`SELECT ci.quantity FROM cart_items ci JOIN carts c ON c.id=ci.cart_id WHERE c.user_id=? AND ci.product_id=?`).bind(actor.id,productId).first<{quantity:number}>(),
    ]);
    const combined=(current?.quantity??0)+quantity,available=product?product.stock_quantity-product.reserved_quantity:0;
    if(!product||!Number.isInteger(quantity)||quantity<1||combined>99||combined>available)return product?c.html(productPage(product,true,'장바구니 수량 또는 재고를 확인해 주세요.'),409):c.notFound();
    const now=Date.now(),cartId=randomHex(16);
    await c.env.DB.batch([
      c.env.DB.prepare(`INSERT INTO carts(id,user_id,created_at,updated_at) VALUES(?,?,?,?) ON CONFLICT(user_id) DO UPDATE SET updated_at=excluded.updated_at`).bind(cartId,actor.id,now,now),
      c.env.DB.prepare(`INSERT INTO cart_items(id,cart_id,product_id,quantity,created_at,updated_at) SELECT ?,id,?,?,?,? FROM carts WHERE user_id=? ON CONFLICT(cart_id,product_id) DO UPDATE SET quantity=quantity+excluded.quantity,updated_at=excluded.updated_at`).bind(randomHex(16),productId,quantity,now,now,actor.id),
    ]);
    return c.redirect('/cart',303);
  });
  app.get('/cart',async c=>{const actor=await readUserSession(c);if(!actor)return c.redirect('/account/login');const error=c.req.query('error');const message=error==='stock'?'판매 상태와 재고 수량을 확인해 주세요.':'';return c.html(cartPage(await cartItems(c.env.DB,actor.id),await readShopSettings(c.env.DB),message));});
  app.post('/cart/items/update',async c=>{
    const actor=await readUserSession(c);if(!actor)return c.redirect('/account/login');
    const body=await c.req.parseBody(),productId=String(body.productId||''),quantity=Number(body.quantity);
    if(!/^[a-f0-9]{32}$/.test(productId)||!Number.isInteger(quantity)||quantity<1||quantity>99)return c.redirect('/cart?error=stock',303);
    const product=await c.env.DB.prepare(`SELECT p.stock_quantity,p.reserved_quantity,p.status FROM products p JOIN cart_items ci ON ci.product_id=p.id JOIN carts c ON c.id=ci.cart_id WHERE p.id=? AND c.user_id=?`).bind(productId,actor.id).first<{stock_quantity:number;reserved_quantity:number;status:string}>();
    if(!product||product.status!=='active'||quantity>product.stock_quantity-product.reserved_quantity)return c.redirect('/cart?error=stock',303);
    await c.env.DB.prepare(`UPDATE cart_items SET quantity=?,updated_at=? WHERE product_id=? AND cart_id=(SELECT id FROM carts WHERE user_id=?)`).bind(quantity,Date.now(),productId,actor.id).run();
    return c.redirect('/cart',303);
  });
  app.post('/cart/items/remove',async c=>{const actor=await readUserSession(c);if(!actor)return c.redirect('/account/login');const body=await c.req.parseBody();await c.env.DB.prepare(`DELETE FROM cart_items WHERE product_id=? AND cart_id=(SELECT id FROM carts WHERE user_id=?)`).bind(String(body.productId||''),actor.id).run();return c.redirect('/cart',303);});
  app.post('/cart/clear',async c=>{const actor=await readUserSession(c);if(!actor)return c.redirect('/account/login');await c.env.DB.prepare(`DELETE FROM cart_items WHERE cart_id=(SELECT id FROM carts WHERE user_id=?)`).bind(actor.id).run();return c.redirect('/cart',303);});
  app.post('/shop/checkout',async c=>{const actor=await readUserSession(c);if(!actor)return c.redirect('/account/login');const items=await cartItems(c.env.DB,actor.id);const settings=await readShopSettings(c.env.DB);if(!items.length)return c.html(cartPage([],settings,'장바구니가 비어 있습니다.'),409);const body=await c.req.parseBody();const result=await createCheckout(c.env,actor.id,{items:items.map(item=>({productId:item.id,quantity:item.quantity})),customer:{name:String(body.name||''),phone:String(body.phone||''),postalCode:String(body.postalCode||''),address:String(body.address||''),addressDetail:String(body.addressDetail||'')}},String(body.idempotencyKey||''));if(result.status===201){await c.env.DB.prepare(`DELETE FROM cart_items WHERE cart_id=(SELECT id FROM carts WHERE user_id=?)`).bind(actor.id).run();return c.redirect(`/account/orders/${String((result.body as {orderId:string}).orderId)}`,303);}return c.html(cartPage(items,settings,String((result.body as {message?:string}).message||'주문을 생성하지 못했습니다.')),result.status as 400|409);});
  app.get('/account/orders',async c=>{const actor=await readUserSession(c);if(!actor)return c.redirect('/account/login');await expireReservations(c.env.DB);const{results}=await c.env.DB.prepare(`SELECT o.id,o.order_number,o.workflow_status,o.total_amount,o.created_at,COUNT(i.id) item_count,MIN(i.product_name) first_product FROM orders o JOIN order_items i ON i.order_id=o.id WHERE o.user_id=? GROUP BY o.id ORDER BY o.created_at DESC`).bind(actor.id).all<OrderRow>();return c.html(ordersPage(results));});
  app.get('/account/orders/:id',async c=>{const actor=await readUserSession(c);if(!actor)return c.redirect('/account/login');const [order,itemResult]=await Promise.all([c.env.DB.prepare(`SELECT o.id,o.order_number,o.workflow_status,o.subtotal_amount,o.shipping_amount,o.discount_amount,o.total_amount,o.created_at,COUNT(i.id) item_count,MIN(i.product_name) first_product,p.status payment_status,p.refunded_amount,s.carrier,s.tracking_number FROM orders o JOIN order_items i ON i.order_id=o.id JOIN payments p ON p.order_id=o.id LEFT JOIN shipments s ON s.order_id=o.id WHERE o.id=? AND o.user_id=? GROUP BY o.id`).bind(c.req.param('id'),actor.id).first<OrderRow & {subtotal_amount:number;shipping_amount:number;discount_amount:number;payment_status:string;refunded_amount:number;carrier:string|null;tracking_number:string|null}>(),c.env.DB.prepare(`SELECT product_name,product_sku,quantity,unit_price FROM order_items WHERE order_id=? ORDER BY rowid`).bind(c.req.param('id')).all<OrderItemRow>()]);return order?c.html(orderDetailPage(order,itemResult.results)):c.notFound();});
  app.post('/api/payments/webhook',async c=>{const raw=await c.req.text();if(!await verifyWebhookSignature(raw,c.req.header('X-Payment-Signature')||'',c.env.PAYMENT_WEBHOOK_SECRET||''))return c.json({error:'invalid_signature'},401);let event:PaymentWebhook;try{event=JSON.parse(raw) as PaymentWebhook;}catch{return c.json({error:'invalid_json'},400);}const result=await processPaymentWebhook(c.env,event,raw);if(result.status===200&&c.get('enabledModuleIds').has('shop-lms'))await processLmsOutbox(c.env);return c.json(result.body,result.status as 200|400|422);});
}
