import assert from 'node:assert/strict';
import test from 'node:test';
import vm from 'node:vm';
import { ADMIN_CLIENT_JS } from '../src/admin/client.ts';
import { ADMIN_THEME } from '../src/admin/styles.ts';
import { adminModules, validateModuleConfiguration } from '../src/admin/modules.ts';
import { adminModulesPage, richDocumentEditor } from '../src/admin/ui.ts';
import { productEditorPage } from '../src/modules/shop/admin.ts';
import { courseEditorPage } from '../src/modules/lms/admin.ts';

test('digital and nonshipping product editors hide physical fulfillment fields on first render', () => {
  for (const product_type of ['digital', 'no_shipping', 'physical']) {
    const item = { id:'a'.repeat(32),name:'상품',slug:'product',product_type,status:'active',tags_json:'[]' } as Parameters<typeof productEditorPage>[0];
    const page = String(productEditorPage(item));
    assert.equal((page.match(/data-product-shipping-field hidden/g)||[]).length, product_type === 'physical' ? 0 : 4);
    for (const label of ['길이(mm)','너비(mm)','높이(mm)']) assert.ok(page.includes(`aria-label="${label}"`));
  }
  assert.match(ADMIN_THEME, /\.field>\.product-dimension-inputs\{order:3;display:grid;grid-template-columns:repeat\(3/);
});

test('switching product type hides fields without deleting their values', () => {
  let listener: () => void = () => {};
  const type = { value:'digital',addEventListener:(_event:string,handler:()=>void)=>{listener=handler} };
  const fields = [{hidden:false,value:'500'},{hidden:false,value:'200'}];
  const begin=ADMIN_CLIENT_JS.indexOf('const productForm=');
  const end=ADMIN_CLIENT_JS.indexOf("productForm?.addEventListener('submit'",begin);
  vm.runInNewContext(ADMIN_CLIENT_JS.slice(begin,end), {one:(selector:string)=>selector==='[data-product-form]'?{}:type,all:()=>fields});
  assert.ok(fields.every(field=>field.hidden));
  type.value='physical';listener();
  assert.ok(fields.every(field=>!field.hidden));
  assert.deepEqual(fields.map(field=>field.value),['500','200']);
});

test('lessons render as collapsible editors with unique rich text controls and publish switches', () => {
  const item={id:'c'.repeat(32),title:'강좌',slug:'course',status:'published',access_type:'paid'} as Parameters<typeof courseEditorPage>[0];
  const lessons=[{id:'d'.repeat(32),title:'차시',content:'<p><strong>학습 내용</strong></p>',status:'published',sort_order:1,is_required:1,is_preview:0}] as Parameters<typeof courseEditorPage>[1];
  const page=String(courseEditorPage(item,lessons));
  assert.equal((page.match(/<details class="lesson-item">/g)||[]).length,2);
  assert.equal((page.match(/data-rich-editor/g)||[]).length,2);
  assert.ok(page.includes('차시 공개'));
  assert.ok(page.includes('lesson-content-'+lessons![0].id));
  assert.ok(page.includes('lesson-content-new'));
  assert.ok(page.includes('/assets/quill.js'));
});

test('lesson rich text preserves existing images while document editor keeps its default policy', () => {
  const value='<p>설명</p><img src="/media/site/sample.png" alt="도표">';
  assert.ok(String(richDocumentEditor(value,'content','lesson','차시',true)).includes('&lt;img'));
  assert.ok(!String(richDocumentEditor(value,'body','terms','약관')).includes('&lt;img'));
  const begin=ADMIN_CLIENT_JS.indexOf("all('[data-lesson-form]').forEach");
  const sync=ADMIN_CLIENT_JS.indexOf('editor._richSync?.()',begin);
  assert.ok(sync>begin && sync<ADMIN_CLIENT_JS.indexOf('new FormData(form)',begin));
});

test('paid course integration is visible and validates its module dependencies', () => {
  assert.ok(adminModules.some(module=>module.id==='shop-lms'));
  const selected=new Set(['users','media','shop','lms','shop-lms']);
  assert.ok(String(adminModulesPage(selected)).includes('value="shop-lms" checked'));
  assert.deepEqual(validateModuleConfiguration([...selected]),[]);
  assert.ok(validateModuleConfiguration(['shop-lms']).length>0);
});
