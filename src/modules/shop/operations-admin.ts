import { Hono } from 'hono';
import { auditFor } from '../../admin/audit.ts';
import { requireApiPermission, requireModulePage, requirePagePermission } from '../../admin/access.ts';
import { integerValue, optionalTextValue, readJson } from '../../lib/validation.ts';
import { randomHex } from '../../security.ts';
import type { AppEnv } from '../../types.ts';
import { paymentsPage, shippingPage, shopDashboardPage, shopSettingsPage, variantsPage, type PaymentEventRow, type ShippingMethodRow, type VariantAdminRow, type VariantProductRow } from './operations.ts';
import { readShopSettings, shopSettingKeys, shopSettingsToRows, type ShopSettings } from './settings.ts';

function checkbox(value: unknown) {
  return value === true || value === 'on' || value === '1';
}

function optionValues(value: unknown) {
  const pairs = String(value || '').split(',').map((part) => part.trim()).filter(Boolean);
  if (!pairs.length || pairs.length > 5) return null;
  const entries: Array<[string,string]> = [];
  for (const pair of pairs) {
    const separator = pair.indexOf('=');
    const key = pair.slice(0, separator).trim();
    const itemValue = pair.slice(separator + 1).trim();
    if (separator < 1 || key.length > 40 || !itemValue || itemValue.length > 80 || entries.some(([name]) => name === key)) return null;
    entries.push([key, itemValue]);
  }
  entries.sort(([left], [right]) => left.localeCompare(right, 'ko'));
  return Object.fromEntries(entries) as Record<string,string>;
}

function shopSettingsInput(data: Record<string, unknown>): ShopSettings | null {
  const storeName = optionalTextValue(data.storeName, 100);
  const businessName = optionalTextValue(data.businessName, 100);
  const representativeName = optionalTextValue(data.representativeName, 80);
  const businessRegistrationNumber = optionalTextValue(data.businessRegistrationNumber, 20);
  const ecommerceRegistrationNumber = optionalTextValue(data.ecommerceRegistrationNumber, 40);
  const businessAddress = optionalTextValue(data.businessAddress, 250);
  const supportPhone = optionalTextValue(data.supportPhone, 30);
  const supportEmail = optionalTextValue(data.supportEmail, 254);
  const privacyOfficer = optionalTextValue(data.privacyOfficer, 80);
  const termsUrl = optionalTextValue(data.termsUrl, 500);
  const privacyUrl = optionalTextValue(data.privacyUrl, 500);
  const refundPolicyUrl = optionalTextValue(data.refundPolicyUrl, 500);
  const textValues = [storeName, businessName, representativeName, businessRegistrationNumber,
    ecommerceRegistrationNumber, businessAddress, supportPhone, supportEmail, privacyOfficer,
    termsUrl, privacyUrl, refundPolicyUrl];
  const operatingStatus = String(data.operatingStatus || '');
  const orderPrefix = String(data.orderPrefix || '').trim().toUpperCase();
  const countryCode = String(data.countryCode || '');
  const timezone = String(data.timezone || '');
  const currency = String(data.currency || '');
  const paymentProvider = String(data.paymentProvider || '');
  const minimumOrderAmount = integerValue(data.minimumOrderAmount, 0, 1_000_000_000);
  const holdStockMinutes = integerValue(data.holdStockMinutes, 5, 1_440);
  const shippingFee = integerValue(data.shippingFee, 0, 10_000_000);
  const freeShippingThreshold = integerValue(data.freeShippingThreshold, 0, 1_000_000_000);
  const autoCompleteDays = integerValue(data.autoCompleteDays, 1, 90);
  const validUrl = (value: string) => !value || value.startsWith('/') || /^https:\/\//.test(value);
  if (textValues.some((value) => value === null)
    || !['preparing', 'open', 'paused'].includes(operatingStatus)
    || !/^[A-Z0-9-]{1,12}$/.test(orderPrefix)
    || countryCode !== 'KR' || timezone !== 'Asia/Seoul' || currency !== 'KRW'
    || paymentProvider !== 'webhook' || minimumOrderAmount === null || holdStockMinutes === null
    || shippingFee === null || freeShippingThreshold === null || autoCompleteDays === null) return null;
  if (supportEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(supportEmail)) return null;
  if (!validUrl(termsUrl!) || !validUrl(privacyUrl!) || !validUrl(refundPolicyUrl!)) return null;
  return {
    storeName: storeName!, operatingStatus: operatingStatus as ShopSettings['operatingStatus'],
    countryCode, timezone, currency, pricesIncludeTax: checkbox(data.pricesIncludeTax),
    guestCheckout: checkbox(data.guestCheckout), minimumOrderAmount,
    showOutOfStock: checkbox(data.showOutOfStock), holdStockMinutes, orderPrefix,
    businessName: businessName!, representativeName: representativeName!,
    businessRegistrationNumber: businessRegistrationNumber!,
    ecommerceRegistrationNumber: ecommerceRegistrationNumber!, businessAddress: businessAddress!,
    supportPhone: supportPhone!, supportEmail: supportEmail!, privacyOfficer: privacyOfficer!,
    termsUrl: termsUrl!, privacyUrl: privacyUrl!, refundPolicyUrl: refundPolicyUrl!,
    shippingFee, freeShippingThreshold, blockInsufficientStock: checkbox(data.blockInsufficientStock),
    autoCompleteDays, paymentProvider,
  };
}

export function registerShopOperationsPages(app: Hono<AppEnv>) {
  app.get('/admin/shop/dashboard', async (c) => {
    const denied = await requireModulePage(c, 'shop');
    if (denied) return denied;
    const seoulDate = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Seoul', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
    const dayStart = new Date(`${seoulDate}T00:00:00+09:00`).getTime();
    const [metrics, settings] = await Promise.all([
      c.env.DB.prepare(`SELECT
        (SELECT COUNT(*) FROM orders WHERE created_at>=?) todayOrders,
        (SELECT COALESCE(SUM(amount),0) FROM payments WHERE status='paid' AND paid_at>=?) todaySales,
        (SELECT COUNT(*) FROM orders WHERE workflow_status='pending_payment') pendingPayments,
        (SELECT COUNT(*) FROM orders WHERE workflow_status IN ('paid','preparing')) preparing,
        (SELECT COUNT(*) FROM refunds WHERE status='requested') refundRequests,
        (SELECT COUNT(*) FROM products WHERE status='active' AND stock_quantity-reserved_quantity<=low_stock_threshold) lowStock,
        (SELECT COUNT(*) FROM payments WHERE status='failed') failedPayments,
        (SELECT COUNT(*) FROM payment_events WHERE status='rejected') rejectedWebhooks`).bind(dayStart, dayStart).first<Record<string, number>>(),
      readShopSettings(c.env.DB),
    ]);
    return c.html(shopDashboardPage({
      todayOrders: Number(metrics?.todayOrders || 0), todaySales: Number(metrics?.todaySales || 0),
      pendingPayments: Number(metrics?.pendingPayments || 0), preparing: Number(metrics?.preparing || 0),
      refundRequests: Number(metrics?.refundRequests || 0), lowStock: Number(metrics?.lowStock || 0),
      failedPayments: Number(metrics?.failedPayments || 0), rejectedWebhooks: Number(metrics?.rejectedWebhooks || 0),
    }, settings, Boolean(c.env.PAYMENT_WEBHOOK_SECRET)));
  });

  app.get('/admin/shop/payments', async (c) => {
    const denied = await requireModulePage(c, 'shop') || await requirePagePermission(c, 'payments.read');
    if (denied) return denied;
    const [settings, events] = await Promise.all([
      readShopSettings(c.env.DB),
      c.env.DB.prepare(`SELECT provider,provider_event_id,event_type,amount,status,rejection_reason,created_at FROM payment_events ORDER BY created_at DESC LIMIT 100`).all<PaymentEventRow>(),
    ]);
    return c.html(paymentsPage(settings, Boolean(c.env.PAYMENT_WEBHOOK_SECRET), events.results));
  });

  app.get('/admin/shop/variants', async (c) => {
    const denied = await requireModulePage(c, 'shop');
    if (denied) return denied;
    const [products, variants] = await Promise.all([
      c.env.DB.prepare(`SELECT id,name,stock_quantity FROM products WHERE status<>'archived' ORDER BY name`).all<VariantProductRow>(),
      c.env.DB.prepare(`SELECT v.id,v.product_id,p.name product_name,v.sku,v.option_values_json,v.price_adjustment,v.stock_quantity,v.reserved_quantity,v.status FROM product_variants v JOIN products p ON p.id=v.product_id ORDER BY p.name,v.created_at`).all<VariantAdminRow>(),
    ]);
    const status = c.req.query('status');
    const message = status === 'created' ? '옵션을 추가했습니다.' : status === 'archived' ? '옵션을 보관했습니다.' : status === 'stock' ? '옵션 재고 합계는 상품 총 재고를 넘을 수 없습니다.' : '';
    return c.html(variantsPage(products.results, variants.results, message));
  });

  app.post('/admin/shop/variants', async (c) => {
    const denied = await requireModulePage(c, 'shop') || await requirePagePermission(c, 'inventory.manage');
    if (denied) return denied;
    const body = await c.req.parseBody();
    const productId = String(body.productId || '');
    const values = optionValues(body.options);
    const sku = optionalTextValue(body.sku, 80);
    const priceAdjustment = integerValue(body.priceAdjustment, -1_000_000_000, 1_000_000_000);
    const stockQuantity = integerValue(body.stockQuantity, 0, 1_000_000);
    const status = String(body.status || '');
    if (!/^[a-f0-9]{32}$/.test(productId) || !values || sku === null || priceAdjustment === null || stockQuantity === null || !['active','sold_out'].includes(status)) return c.text('옵션 값을 확인해 주세요.', 400);
    const product = await c.env.DB.prepare(`SELECT stock_quantity,(SELECT COALESCE(SUM(stock_quantity),0) FROM product_variants WHERE product_id=products.id AND status<>'archived') variant_stock FROM products WHERE id=? AND status<>'archived'`).bind(productId).first<{stock_quantity:number;variant_stock:number}>();
    if (!product) return c.notFound();
    if (Number(product.variant_stock) + stockQuantity > product.stock_quantity) return c.redirect('/admin/shop/variants?status=stock', 303);
    const id = randomHex(16), now = Date.now(), optionJson = JSON.stringify(values);
    try {
      await c.env.DB.batch([
        c.env.DB.prepare(`INSERT INTO product_variants(id,product_id,sku,option_signature,option_values_json,price_adjustment,stock_quantity,status,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?,?,?)`).bind(id,productId,sku?.toUpperCase()||null,optionJson,optionJson,priceAdjustment,stockQuantity,status,now,now),
        auditFor(c,'product.variant.create','product_variant',id,{productId,stockQuantity,status}),
      ]);
    } catch (error) {
      if (error instanceof Error && /unique/i.test(error.message)) return c.text('같은 옵션 조합 또는 SKU가 이미 있습니다.', 409);
      throw error;
    }
    return c.redirect('/admin/shop/variants?status=created', 303);
  });

  app.post('/admin/shop/variants/:id/archive', async (c) => {
    const denied = await requireModulePage(c, 'shop') || await requirePagePermission(c, 'inventory.manage');
    if (denied) return denied;
    const variant = await c.env.DB.prepare(`SELECT id,reserved_quantity FROM product_variants WHERE id=?`).bind(c.req.param('id')).first<{id:string;reserved_quantity:number}>();
    if (!variant) return c.notFound();
    if (variant.reserved_quantity > 0) return c.text('예약 재고가 있는 옵션은 보관할 수 없습니다.', 409);
    await c.env.DB.batch([
      c.env.DB.prepare(`UPDATE product_variants SET status='archived',updated_at=? WHERE id=?`).bind(Date.now(),variant.id),
      auditFor(c,'product.variant.archive','product_variant',variant.id),
    ]);
    return c.redirect('/admin/shop/variants?status=archived', 303);
  });

  app.get('/admin/shop/shipping', async (c) => {
    const denied = await requireModulePage(c,'shop');
    if (denied) return denied;
    const {results}=await c.env.DB.prepare(`SELECT m.id,m.zone_id,z.name zone_name,z.postal_patterns_json,m.method_type,m.name,m.fee_amount,m.free_over_amount,m.enabled FROM shipping_methods m JOIN shipping_zones z ON z.id=m.zone_id ORDER BY z.sort_order,m.sort_order,m.created_at`).all<ShippingMethodRow>();
    const status=c.req.query('status');
    return c.html(shippingPage(results,status==='created'?'배송 방법을 추가했습니다.':status==='disabled'?'배송 방법을 중지했습니다.':''));
  });

  app.post('/admin/shop/shipping',async c=>{
    const denied=await requireModulePage(c,'shop')||await requirePagePermission(c,'shop.settings.manage');
    if(denied)return denied;
    const body=await c.req.parseBody(),zoneName=optionalTextValue(body.zoneName,80),name=optionalTextValue(body.name,80),methodType=String(body.methodType||''),feeAmount=integerValue(body.feeAmount,0,10_000_000),freeOver=integerValue(body.freeOverAmount||0,0,1_000_000_000);
    const prefixes=String(body.postalPrefixes||'').split(',').map(value=>value.trim()).filter(Boolean);
    if(!zoneName||!name||!['flat_rate','free_shipping','local_pickup'].includes(methodType)||feeAmount===null||freeOver===null||prefixes.length>100||prefixes.some(value=>!/^[0-9A-Za-z -]{1,20}$/.test(value)))return c.text('배송 설정값을 확인해 주세요.',400);
    const zoneId=randomHex(16),methodId=randomHex(16),now=Date.now();
    await c.env.DB.batch([
      c.env.DB.prepare(`INSERT INTO shipping_zones(id,name,country_code,postal_patterns_json,created_at,updated_at) VALUES(?,?,'KR',?,?,?)`).bind(zoneId,zoneName,JSON.stringify(prefixes),now,now),
      c.env.DB.prepare(`INSERT INTO shipping_methods(id,zone_id,method_type,name,fee_amount,free_over_amount,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?)`).bind(methodId,zoneId,methodType,name,feeAmount,freeOver||null,now,now),
      auditFor(c,'shipping.method.create','shipping_method',methodId,{zoneId,methodType}),
    ]);
    return c.redirect('/admin/shop/shipping?status=created',303);
  });

  app.post('/admin/shop/shipping/:id/disable',async c=>{
    const denied=await requireModulePage(c,'shop')||await requirePagePermission(c,'shop.settings.manage');
    if(denied)return denied;
    const result=await c.env.DB.prepare(`UPDATE shipping_methods SET enabled=0,updated_at=? WHERE id=? AND enabled=1`).bind(Date.now(),c.req.param('id')).run();
    if(!result.meta.changes)return c.notFound();
    await auditFor(c,'shipping.method.disable','shipping_method',c.req.param('id')).run();
    return c.redirect('/admin/shop/shipping?status=disabled',303);
  });

  app.get('/admin/shop/settings', async (c) => {
    const denied = await requireModulePage(c, 'shop') || await requirePagePermission(c, 'shop.settings.manage');
    if (denied) return denied;
    return c.html(shopSettingsPage(await readShopSettings(c.env.DB)));
  });
}

export function registerShopOperationsApi(app: Hono<AppEnv>) {
  app.post('/api/admin/shop/settings', async (c) => {
    const denied = requireApiPermission(c, 'shop.settings.manage');
    if (denied) return denied;
    const settings = shopSettingsInput(await readJson(c.req));
    if (!settings) return c.json({ error: 'invalid_input', message: '설정값을 확인해 주세요.' }, 400);
    const values = shopSettingsToRows(settings);
    const now = Date.now();
    await c.env.DB.batch([
      ...shopSettingKeys.map((key) => c.env.DB.prepare(`INSERT INTO site_settings(setting_key,setting_value,updated_at) VALUES(?,?,?) ON CONFLICT(setting_key) DO UPDATE SET setting_value=excluded.setting_value,updated_at=excluded.updated_at`).bind(key, values[key], now)),
      auditFor(c, 'shop.settings.update', 'settings', 'shop', { changedKeys: shopSettingKeys }),
    ]);
    return c.json({ ok: true });
  });
}
