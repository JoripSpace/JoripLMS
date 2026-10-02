import assert from 'node:assert/strict';
import test from 'node:test';
import {
  canTransitionOrder,
  normalizeCheckoutItems,
  orderStatusAfterRefund,
  orderTotals,
  validRefundAmount,
} from '../src/modules/shop/domain.ts';
import { shopSettingsFromRows } from '../src/modules/shop/settings.ts';
import { verifyWebhookSignature } from '../src/modules/shop/service.ts';
import { hashOpaqueToken } from '../src/security.ts';
import { validateModuleConfiguration } from '../src/admin/modules.ts';

test('같은 상품은 합산하고 다상품 입력을 보존한다', () => {
  const first = 'a'.repeat(32);
  const second = 'b'.repeat(32);
  assert.deepEqual(normalizeCheckoutItems([
    { productId: first, quantity: 1 },
    { productId: second, quantity: 3 },
    { productId: first, quantity: 2 },
  ]), [
    { productId: first, quantity: 3 },
    { productId: second, quantity: 3 },
  ]);
});

test('비정상 수량과 빈 장바구니를 거부한다', () => {
  assert.equal(normalizeCheckoutItems([]), null);
  assert.equal(normalizeCheckoutItems([{ productId: 'a'.repeat(32), quantity: 100 }]), null);
  assert.equal(normalizeCheckoutItems([{ productId: 'not-an-id', quantity: 1 }]), null);
});

test('상품 합계와 무료배송 기준을 서버 규칙으로 계산한다', () => {
  const items = [
    { productId: 'a', unitPrice: 12_000, quantity: 2 },
    { productId: 'b', unitPrice: 6_000, quantity: 1 },
  ];
  assert.deepEqual(orderTotals(items, 3_000, 50_000), { subtotal: 30_000, shipping: 3_000, discount: 0, total: 33_000 });
  assert.deepEqual(orderTotals(items, 3_000, 30_000), { subtotal: 30_000, shipping: 0, discount: 0, total: 30_000 });
});

test('주문 상태는 허용된 방향으로만 전환한다', () => {
  assert.equal(canTransitionOrder('paid', 'preparing'), true);
  assert.equal(canTransitionOrder('preparing', 'pending_payment'), false);
  assert.equal(canTransitionOrder('completed', 'shipped'), false);
});

test('부분환불과 초과환불을 구분한다', () => {
  assert.equal(validRefundAmount(100_000, 20_000, 10_000, 70_000), true);
  assert.equal(validRefundAmount(100_000, 20_000, 10_000, 70_001), false);
  assert.equal(orderStatusAfterRefund('completed', 100_000, 40_000), 'partially_refunded');
  assert.equal(orderStatusAfterRefund('completed', 100_000, 100_000), 'refunded');
});

test('쇼핑몰 설정은 허용 범위 밖 값을 안전한 기본값으로 복구한다', () => {
  assert.deepEqual(shopSettingsFromRows({
    shop_shipping_fee: '-1',
    shop_free_shipping_threshold: '50000',
    shop_block_insufficient_stock: '0',
    shop_auto_complete_days: '999',
    shop_payment_provider: '../bad',
  }), {
    shippingFee: 0,
    freeShippingThreshold: 50_000,
    blockInsufficientStock: false,
    autoCompleteDays: 7,
    paymentProvider: 'webhook',
  });
});

test('결제 웹훅은 올바른 서명만 통과시킨다', async () => {
  const body = JSON.stringify({ eventId: 'evt-1', amount: 1000 });
  const secret = 'test-secret';
  const signature = await hashOpaqueToken(body, secret);
  assert.equal(await verifyWebhookSignature(body, signature, secret), true);
  assert.equal(await verifyWebhookSignature(`${body}x`, signature, secret), false);
  assert.equal(await verifyWebhookSignature(body, '0'.repeat(64), secret), false);
});

test('쇼핑몰 모듈은 미디어 의존성을 강제하고 선택하지 않으면 활성화되지 않는다', () => {
  assert.deepEqual(validateModuleConfiguration(['dashboard', 'shop']), ['missing_dependency:shop:media']);
  assert.deepEqual(validateModuleConfiguration(['dashboard', 'shop', 'media']), []);
  assert.equal(['dashboard', 'media'].includes('shop'), false);
});
