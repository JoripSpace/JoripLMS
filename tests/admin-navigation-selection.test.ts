import assert from 'node:assert/strict';
import test from 'node:test';
import { adminLayout } from '../src/admin/ui.ts';

const modules = new Set(['dashboard','users','posts','media','shop','lms','inquiries','operations','modules','settings']);
function selection(path:string) {
  const output = String(adminLayout('검증','본문' as never,path,modules));
  const nav = output.match(/<nav class="admin-nav"[^>]*>([\s\S]*?)<\/nav>/)![1];
  const current = [...nav.matchAll(/<a\b[^>]*aria-current=(?:"page"|page)[^>]*>[\s\S]*?<\/a>/g)];
  return {output, nav, current:current.map(([tag])=>tag.match(/href=(?:"([^"]+)"|([^ >]+))/)!.slice(1).find(Boolean))};
}

test('each nested admin page selects one specific destination',()=>{
  const cases = new Map([
    ['/admin/lms','/admin/lms'],
    ['/admin/lms/courses/example?tab=access','/admin/lms'],
    ['/admin/lms/access?userId=example','/admin/lms/access'],
    ['/admin/lms/enrollments?page=2','/admin/lms/enrollments'],
    ['/admin/lms/learning?state=expired','/admin/lms/learning'],
    ['/admin/users/settings','/admin/users/settings'],
    ['/admin/shop/orders/new','/admin/shop/orders/new'],
    ['/admin/shop/categories','/admin/shop/categories'],
    ['/admin/shop/products/example','/admin/shop'],
    ['/admin/shop/orders?status=paid','/admin/shop/orders?status=paid'],
    ['/admin/shop/orders?group=return&status=return_requested','/admin/shop/orders?group=return'],
  ]);
  for(const [path,expected] of cases) {
    const {nav,current}=selection(path);
    assert.deepEqual(current,[expected],path);
    assert.equal([...nav.matchAll(/class="admin-nav-parent admin-nav-toggle is-active"/g)].length,1,path);
  }
});

test('manual orders belong to orders, and disabled learning destinations are absent',()=>{
  const {nav}=selection('/admin/shop/orders/new');
  const orders=nav.match(/id=admin-subnav-shop-orders[^>]*>([\s\S]*?)<\/div>/)![1];
  const learning=nav.match(/id=admin-subnav-lms[^>]*>([\s\S]*?)<\/div>/)![1];
  assert.match(orders,/수동 주문 등록/);
  assert.doesNotMatch(learning,/수동 주문 등록/);
  const disabled=String(adminLayout('주문','본문' as never,'/admin/shop/orders',new Set(['shop','users','dashboard'])));
  assert.doesNotMatch(disabled,/수동 주문 등록|admin-subnav-lms/);
});
