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
  assert.match(page, /name="testClientId"/);
  assert.match(page, /name="testSecretKey" type="password"/);
  assert.match(page, /name="liveClientId"/);
  assert.match(page, /name="liveSecretKey" type="password"/);
  assert.match(page, /NICEPAY Client ID와 Secret Key는 CMS에 암호화해 저장합니다/);
  assert.match(page, /action="\/admin\/shop\/payments\/manual\/config"/);
  assert.match(page, /action="\/admin\/shop\/payments\/webhook\/config"/);
});

test('NICEPAY Client ID는 관리자 화면에 표시하고 Secret Key는 상태만 표시한다', () => {
  const settings = {
    paymentProvider: 'nicepay', bankName: '', bankAccount: '', bankHolder: '', bankDepositHours: 24,
  } as unknown as Parameters<typeof paymentsPage>[0];
  const page = String(paymentsPage(settings, {
    webhook: false, tossTest: false, tossLive: false,
    nicepayTest: true, nicepayLive: false,
    nicepayTestClientId: 'S2_testclient123', nicepayLiveClientId: 'R1_liveclient123',
  }, [{
    provider: 'nicepay', environment: 'test', status: 'configured', enabled: 1, public_client_key: 'S2_testclient123',
    last_tested_at: null, last_test_status: null, last_error_code: null, last_webhook_at: null,
  }], []));

  assert.match(page, /name="testClientId" value="S2_testclient123"/);
  assert.match(page, /name="liveClientId" value="R1_liveclient123"/);
  assert.match(page, /Secret Key<\/dt><dd>등록됨/);
  assert.match(page, /name="testSecretKey" type="password"/);
  assert.doesNotMatch(page, /value="(?:sample|test)_secret/);
  assert.ok(page.includes('/api/payments/nicepay/return'));
  assert.doesNotMatch(page, /payment-notify\/api\/payments\/nicepay\/return/);
});
