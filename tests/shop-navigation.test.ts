import assert from 'node:assert/strict';
import test from 'node:test';
import { adminNavigation, adminModules, adminModuleGroups } from '../src/admin/modules.ts';
import { adminLayout } from '../src/site.ts';

test('쇼핑몰 메뉴는 주문 상태별 처리 큐와 건수 키를 제공한다', () => {
  const shop = adminNavigation.find((item) => item.id === 'shop');
  assert.equal(shop?.label, '쇼핑몰');
  assert.equal(adminModuleGroups.find((group) => group.id === 'commerce')?.label, '쇼핑몰');
  assert.equal(adminModules.find((module) => module.id === 'shop')?.label, '쇼핑몰');

  const children = shop?.children ?? [];
  const expected = new Map([
    ['전체 주문', 'all'],
    ['신규 주문', 'paid'],
    ['결제 확인', 'payment_review'],
    ['배송 전', 'pre_shipping'],
    ['결제 대기', 'pending_payment'],
    ['배송 중', 'shipped'],
    ['배송 완료', 'delivered'],
    ['구매 확정', 'completed'],
    ['요청 처리', 'claim_requested'],
    ['취소 요청', 'cancel_requested'],
    ['취소 완료', 'cancelled'],
    ['반품 요청', 'return_requested'],
    ['반품 진행', 'return_in_progress'],
    ['반품 완료', 'returned'],
    ['교환 요청', 'exchange_requested'],
    ['교환 진행', 'exchange_in_progress'],
    ['교환 완료', 'exchanged'],
    ['환불 대기', 'refund_requested'],
    ['환불 완료', 'refund_completed'],
    ['결제 실패', 'failed'],
  ]);
  for (const [label, countKey] of expected) {
    assert.equal(children.find((item) => item.label === label)?.countKey, countKey, `${label} 건수 키`);
  }
});

test('쇼핑몰 메뉴는 상품·주문·설정 섹션으로 나뉜다', () => {
  const output = String(adminLayout('주문 관리', '본문' as never, '/admin/shop/orders?status=cancel_requested'));
  assert.match(output, /data-admin-nav-toggle data-module-id=shop[^>]*[^]*<span>쇼핑몰<\/span>/);
  assert.match(output, /id=admin-subnav-shop/);
  assert.doesNotMatch(output, /id=admin-subnav-shop-(?:products|orders|operations)/);
  assert.match(output, /aria-controls=admin-subnav-shop/);
  assert.match(output, /admin-subnav-section[^>]*><span>상품 관리<\/span>/);
  assert.match(output, /admin-subnav-section[^>]*><span>주문 관리<\/span>/);
  assert.match(output, /admin-subnav-section[^>]*><span>쇼핑몰 설정<\/span>/);
  assert.doesNotMatch(output, /<span>상품<\/span><span class="admin-nav-chevron-wrap"/);
  assert.doesNotMatch(output, /<span>주문<\/span><span class="admin-nav-chevron-wrap"/);
  assert.doesNotMatch(output, /<span>쇼핑몰 운영<\/span><span class="admin-nav-chevron-wrap"/);
  assert.doesNotMatch(output, /admin-subnav-subsection|처리 필요|배송 진행|취소·반품·교환/);
  assert.doesNotMatch(output, /<span>요청 처리<\/span>/);
  assert.match(output, /data-admin-nav-status=cancel_requested/);
  assert.match(output, /href=(?:"\/admin\/shop\/orders\?status=cancel_requested"|\/admin\/shop\/orders\?status=cancel_requested) aria-current=(?:"page"|page)/);
  assert.match(output, /class=(?:"admin-subnav-link is-active"|admin-subnav-link is-active)/);
  assert.doesNotMatch(output, /admin-subnav-link is-nested/);
  assert.doesNotMatch(output, /href=""/);
  assert.match(output, /<!-- shop-nav-count:all -->/);
  assert.match(output, /<!-- shop-nav-count:cancel_requested -->/);
});

test('게시판 하위 메뉴는 상태가 없어도 CSS 클래스를 유지한다', () => {
  const output = String(adminLayout('게시판 목록', '본문' as never, '/admin/boards'));
  assert.match(output, /data-module-id=posts\s+class=(?:"admin-subnav-link is-active"|admin-subnav-link is-active)/);
  assert.doesNotMatch(output, /data-admin-nav-status=["']class=admin-subnav-link/);
});
