import assert from 'node:assert/strict';
import test from 'node:test';
import { hasPermission } from '../src/admin/permissions.ts';
import { paymentsPage, shopDashboardPage } from '../src/modules/shop/operations.ts';
import { shopSettingsFromRows } from '../src/modules/shop/settings.ts';

test('결제 설정 화면은 Secret 원문 입력이나 값을 렌더링하지 않는다',()=>{
  const page=String(paymentsPage(shopSettingsFromRows({shop_payment_provider:'webhook'}),{webhook:true,tossTest:false,tossLive:false},[{provider:'webhook',environment:'test',status:'configured',enabled:1,public_client_key:null,last_tested_at:null,last_test_status:null,last_error_code:null,last_webhook_at:null}],[]));
  assert.match(page,/PAYMENT_WEBHOOK_SECRET 등록됨/);
  assert.match(page,/토스페이먼츠 V2/);
  assert.doesNotMatch(page,/type="password"/);
  assert.doesNotMatch(page,/name="secret"/);
});

test('쇼핑 대시보드는 샘플 수치 대신 전달된 실제 집계만 표시한다',()=>{
  const page=String(shopDashboardPage({todayOrders:0,todaySales:0,pendingPayments:0,preparing:0,refundRequests:0,lowStock:0,failedPayments:0,rejectedWebhooks:0},shopSettingsFromRows({}),false));
  assert.match(page,/운영 준비/);
  assert.match(page,/결제 Secret·Provider 활성화/);
  assert.doesNotMatch(page,/1,234|샘플/);
});

test('개인 주문정보와 고위험 쇼핑 작업 권한을 일반 조회 역할과 분리한다',()=>{
  assert.equal(hasPermission('viewer','customer_data.read'),false);
  assert.equal(hasPermission('commerce','customer_data.read'),true);
  assert.equal(hasPermission('commerce','payments.refund'),true);
  assert.equal(hasPermission('commerce','shop.settings.manage'),true);
  assert.equal(hasPermission('commerce','returns.manage'),true);
});
