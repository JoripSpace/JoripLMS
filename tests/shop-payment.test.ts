import assert from 'node:assert/strict';
import test from 'node:test';
import { confirmTossPaymentApi, paymentProvider } from '../src/modules/shop/payment.ts';

const env = {
  TOSS_PAYMENTS_TEST_SECRET_KEY: 'test_sk_unit_secret',
} as never;

test('토스 승인 API는 Secret을 Basic 인증에만 사용하고 서버 금액을 전송한다', async () => {
  const originalFetch = globalThis.fetch;
  let request: { url: string; init?: RequestInit } | undefined;
  globalThis.fetch = (async (url, init) => {
    request = { url: String(url), init };
    return new Response(JSON.stringify({
      paymentKey: 'payment-key', orderId: 'ORD-123456', status: 'DONE', totalAmount: 12000,
    }), { status: 200, headers: { 'Content-Type': 'application/json' } });
  }) as typeof fetch;
  try {
    const result = await confirmTossPaymentApi(env, 'test', { paymentKey: 'payment-key', orderId: 'ORD-123456', amount: 12000 });
    assert.equal(result.status, 'DONE');
    assert.equal(request?.url, 'https://api.tosspayments.com/v1/payments/confirm');
    assert.equal(request?.init?.method, 'POST');
    assert.equal(JSON.parse(String(request?.init?.body)).amount, 12000);
    const headers = request?.init?.headers as Record<string,string>;
    assert.equal(headers.Authorization, `Basic ${btoa('test_sk_unit_secret:')}`);
    assert.doesNotMatch(String(request?.init?.body), /test_sk_unit_secret/);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('토스 부분환불은 환불 ID를 멱등키로 전달하고 완료 거래키를 반환한다', async () => {
  const originalFetch = globalThis.fetch;
  let request: { url: string; init?: RequestInit } | undefined;
  globalThis.fetch = (async (url, init) => {
    request = { url: String(url), init };
    return new Response(JSON.stringify({
      paymentKey: 'payment-key', orderId: 'ORD-123456', status: 'PARTIAL_CANCELED', totalAmount: 12000,
      cancels: [{ transactionKey: 'cancel-transaction', cancelStatus: 'DONE', cancelAmount: 3000 }],
    }), { status: 200, headers: { 'Content-Type': 'application/json' } });
  }) as typeof fetch;
  try {
    const result = await paymentProvider('toss_payments_v2', env, 'test').requestRefund({
      paymentId: 'payment-key', refundId: 'refund-id', amount: 3000, reason: '고객 요청',
    });
    assert.deepEqual(result, { accepted: true, completed: true, providerRefundId: 'cancel-transaction' });
    assert.equal(request?.url, 'https://api.tosspayments.com/v1/payments/payment-key/cancel');
    const headers = request?.init?.headers as Record<string,string>;
    assert.equal(headers['Idempotency-Key'], 'refund-id');
    assert.deepEqual(JSON.parse(String(request?.init?.body)), { cancelReason: '고객 요청', cancelAmount: 3000 });
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('무통장입금 Provider는 외부 호출 없이 입금 대기 거래를 만든다',async()=>{
  const intent=await paymentProvider('manual').createIntent({orderId:'order-id',orderNumber:'ORD-123456',amount:22000,currency:'KRW'});
  assert.deepEqual(intent,{provider:'manual',providerPaymentId:'bank_order-id',amount:22000,currency:'KRW'});
});
