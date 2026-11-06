import assert from 'node:assert/strict';
import test from 'node:test';
import { paymentsPage } from '../src/modules/shop/operations.ts';

test('PG 설정 화면은 현재 결제수단을 먼저 펼치고 연결 폼을 서비스별로 구분한다', () => {
  const settings = {
    paymentProvider: 'manual',
    bankName: '테스트 은행',
    bankAccount: '000-0000',
    bankHolder: '테스트',
    bankDepositHours: 24,
  } as unknown as Parameters<typeof paymentsPage>[0];
  const page = String(paymentsPage(settings, {
    webhook: false,
    tossTest: false,
    tossLive: false,
    nicepayTest: false,
    nicepayLive: false,
  }, [], []));

  assert.match(page, /현재 기본 결제수단/);
  assert.match(page, /data-payment-provider="manual" open/);
  assert.match(page, /data-payment-provider="toss_payments_v2"/);
  assert.match(page, /data-payment-provider="nicepay"/);
  assert.match(page, /data-payment-provider="webhook"/);
  assert.doesNotMatch(page, /선택 Provider/);
  assert.match(page, /action="\/admin\/shop\/payments\/toss\/config"/);
  assert.match(page, /action="\/admin\/shop\/payments\/nicepay\/config"/);
  assert.match(page, /action="\/admin\/shop\/payments\/manual\/config"/);
  assert.match(page, /action="\/admin\/shop\/payments\/webhook\/config"/);
});