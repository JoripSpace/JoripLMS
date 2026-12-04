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
    assert.match(page, /data-rich-media-open="featured">미디어에서 선택/);
    assert.equal((page.match(/data-rich-media-dialog hidden/g) ?? []).length, 1);
    assert.doesNotMatch(page, /data-image-file/);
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
  const end=ADMIN_CLIENT_JS.indexOf('const shopCategoryForm=',begin);
  vm.runInNewContext(ADMIN_CLIENT_JS.slice(begin,end), {one:(selector:string)=>selector==='[data-product-form]'?{}:type,all:()=>fields});
  assert.ok(fields.every(field=>field.hidden));
  type.value='physical';listener();
  assert.ok(fields.every(field=>!field.hidden));
  assert.deepEqual(fields.map(field=>field.value),['500','200']);
});

test('lessons render as collapsible editors with unique rich text controls and publish switches', () => {
  const item={id:'c'.repeat(32),title:'강의',slug:'course',status:'published',access_type:'paid'} as Parameters<typeof courseEditorPage>[0];
  const lessons=[{id:'d'.repeat(32),title:'차시',content:'<p><strong>학습 내용</strong></p>',status:'published',sort_order:1,is_required:1,is_preview:0}] as Parameters<typeof courseEditorPage>[1];
  const page=String(courseEditorPage(item,lessons));
  assert.equal((page.match(/<details class="lesson-item">/g)||[]).length,1);
  const editorIds = [...page.matchAll(/<textarea id=["]?([^"\s>]+)["]? name=[^>]*data-rich-value/g)].map(([,id]) => id);
  assert.equal(editorIds.length, 7);
  assert.equal(new Set(editorIds).size, editorIds.length);
  assert.ok(editorIds.includes('lesson-content-batch-new-question-0-prompt'));
  assert.ok(editorIds.includes('lesson-content-batch-new-question-0-explanation'));
  assert.ok(page.includes('차시 공개'));
  assert.ok(page.includes('lesson-content-'+lessons![0].id));
  assert.match(page, /<template data-lesson-template><details class="lesson-item" open>/);
  assert.ok(page.includes('lesson-content-batch-new'));
  assert.ok(page.includes('/assets/quill.js'));
  assert.match(page, /name="duration_seconds"[^>]* disabled/);
  assert.doesNotMatch(page, /lesson-item-action/);
});

test('lesson rich text preserves existing images while document editor keeps its default policy', () => {
  const value='<p>설명</p><img src="/media/site/sample.png" alt="도표">';
  assert.ok(String(richDocumentEditor(value,'content','lesson','차시',{allowImages:true})).includes('&lt;img'));
  assert.ok(!String(richDocumentEditor(value,'body','terms','약관')).includes('&lt;img'));
  const begin=ADMIN_CLIENT_JS.indexOf("function lessonFormData");
  const sync=ADMIN_CLIENT_JS.indexOf('editor._richSync?.()',begin);
  assert.ok(sync>begin && sync<ADMIN_CLIENT_JS.indexOf('new FormData(form)',begin));
});

test('course purchase enrollment has no separate switch and legacy module ids remain valid', () => {
  assert.ok(!adminModules.some(module => module.id === 'shop-lms'));
  const selected = new Set(['users', 'media', 'shop', 'lms', 'shop-lms']);
  assert.doesNotMatch(String(adminModulesPage(selected)), /value="shop-lms"/);
  assert.deepEqual(validateModuleConfiguration([...selected]), []);
  assert.deepEqual(validateModuleConfiguration(['shop-lms', 'users', 'lms']), []);
});

test('course editing exposes separate refreshable tabs and keeps every settings field in its form', () => {
  const item={id:'c'.repeat(32),title:'강의',slug:'course',status:'published',access_type:'paid'} as Parameters<typeof courseEditorPage>[0];
  const page=String(courseEditorPage(item,[],{tab:'lessons'}));
  assert.equal((page.match(/role="tab"/g)||[]).length,2);
  assert.match(page,/id="?course-tab-lessons"?[^>]*aria-selected="?true"?/);
  assert.match(page,/id="course-panel-basic"[^>]* hidden/);
  assert.doesNotMatch(page,/id="course-panel-lessons"[^>]* hidden/);
  assert.ok(page.includes('name="title"') && page.includes('name="image_key"'));
  assert.match(page, /data-rich-media-open="featured">미디어에서 선택/);
  assert.equal((page.match(/data-rich-media-dialog hidden/g) ?? []).length, 1);
  assert.doesNotMatch(page,/name="product_id"|course-tab-students|분류·강사·등록 안내/);
  assert.match(page,/\/admin\/lms\/learning\?course=/);
  // The basic tab mirrors the product editor: its sidebar stays inside the settings form.
  const form=page.slice(page.search(/<form id="?course-editor-form/),page.indexOf('</form>'));
  assert.match(form,/<aside class="admin-inspector">[\s\S]*name="status"[\s\S]*name="image_key"[\s\S]*<\/aside>/);
});

test('course tabs switch panels without replacing inputs and support keyboard navigation', () => {
  const ids=['basic','lessons'];
  const tabs=ids.map(id=>({dataset:{courseTab:id},attrs:{} as Record<string,string>,tabIndex:0,focused:false,handlers:{} as Record<string,Function>,setAttribute(key:string,value:string){this.attrs[key]=value},addEventListener(key:string,handler:Function){this.handlers[key]=handler},focus(){this.focused=true}}));
  const panels=ids.map(id=>({dataset:{coursePanel:id},hidden:false}));
  const settings={dataset:{id:'existing'},hidden:false,value:'저장 전 강의명'},save={hidden:false};
  let url:URL|undefined;
  const start=ADMIN_CLIENT_JS.indexOf('const courseEditorTabs=');
  const end=ADMIN_CLIENT_JS.indexOf('\n',start);
  vm.runInNewContext(ADMIN_CLIENT_JS.slice(start,end),{one:(selector:string)=>selector==='[data-course-editor]'?{}:selector==='[data-course-settings-form]'?settings:save,all:(selector:string)=>selector==='[data-course-tab]'?tabs:panels,location:{href:'https://example.com/admin/lms/courses/123'},URL,history:{replaceState:(_a:unknown,_b:string,next:URL)=>{url=next}}});
  tabs[1].handlers.click();
  assert.equal(settings.hidden,true);
  assert.equal(save.hidden,true);
  assert.deepEqual(panels.map(panel=>panel.hidden),[true,false]);
  assert.equal(url?.searchParams.get('tab'),'lessons');
  tabs[1].handlers.keydown({key:'ArrowLeft',preventDefault(){}});
  assert.equal(settings.hidden,false);
  assert.equal(tabs[0].focused,true);
  assert.equal(settings.value,'저장 전 강의명');
});
