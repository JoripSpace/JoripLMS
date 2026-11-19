import test from 'node:test';
import assert from 'node:assert/strict';
import { Hono } from 'hono';
import { memoryD1 } from './support/sqlite.ts';
import worker from '../src/index.ts';
import { issueAdminSession } from '../src/security.ts';
import type { AppEnv } from '../src/types.ts';

test('one catalog includes VOD, free courses and physical goods without duplicate linked courses',async()=>{
  const {db,sqlite,close}=memoryD1();try{
    const baseline=Number(sqlite.prepare('SELECT (SELECT count(*) FROM products)+(SELECT count(*) FROM courses c WHERE NOT EXISTS(SELECT 1 FROM course_products cp WHERE cp.course_id=c.id)) n').get()!.n);
    sqlite.exec(`INSERT INTO site_settings(setting_key,setting_value,updated_at) VALUES('enabled_modules','["dashboard","users","media","shop","lms"]',1) ON CONFLICT(setting_key) DO UPDATE SET setting_value=excluded.setting_value;
      INSERT INTO admin_accounts(username,password_salt,password_hash,updated_at,role,status,setup_completed) VALUES('admin','fixture','fixture',1,'super_admin','active',1);
      INSERT INTO products(id,slug,name,price,catalog_type,created_at,updated_at) VALUES('p','physical-item','배송 검증',500,'physical',1,1),('v','vod-item','VOD 검증',1000,'digital',2,2);
      INSERT INTO courses(id,slug,title,status,access_type,created_at,updated_at) VALUES('c','paid-course','유료 강좌','published','paid',1,1),('f','free-course','무료 강좌','published','free',3,3);
      INSERT INTO course_products(course_id,product_id,created_at) VALUES('c','v',1);`);
    const env={DB:db,STORAGE:{} as R2Bucket,SESSION_HASH_SALT:'test',DATA_ENCRYPTION_KEY:'test'};
    const ctx={waitUntil(){},passThroughOnException(){}} as ExecutionContext;
    const login=new Hono<AppEnv>();login.get('/',async c=>{await issueAdminSession(c,'admin');return c.text('ok')});
    const loginResponse=await login.fetch(new Request('https://example.test'),env,ctx);
    const cookie=loginResponse.headers.get('set-cookie')!.split(';')[0];
    const get=(path:string)=>worker.fetch(new Request('https://example.test'+path,{headers:{cookie}}),env,ctx);
    const post=(path:string, body:unknown, session=cookie)=>worker.fetch(new Request('https://example.test'+path,{
      method:'POST',headers:{cookie:session,origin:'https://example.test','content-type':'application/json'},body:JSON.stringify(body),
    }),env,ctx);
    const all=await get('/admin/shop');assert.equal(all.status,200);const allHtml=await all.text();
    assert.ok(allHtml.includes('VOD 검증'));assert.ok(allHtml.includes('배송 검증'));assert.ok(allHtml.includes('무료 강좌'));
    assert.ok(allHtml.includes('<span class="admin-count">'+(baseline+3)+'</span>'));
    assert.ok(allHtml.includes('/admin/lms/courses/c'));assert.ok(allHtml.includes('/admin/lms/courses/f'));
    const vod=await (await get('/admin/shop?type=vod')).text();assert.ok(vod.includes('VOD 검증'));assert.ok(vod.includes('무료 강좌'));assert.ok(!vod.includes('배송 검증'));
    const search=await (await get('/admin/shop?type=vod&q=무료')).text();assert.ok(search.includes('무료 강좌'));assert.ok(!search.includes('VOD 검증'));
    assert.match(vod, /data-admin-order-toggle/);
    assert.match(vod, /class="content-tab active" href="?\/admin\/shop\?type=vod"? aria-current="?page"?>VOD 강좌/);
    assert.match(vod, /data-course-delete data-id=f/);
    assert.match(vod, /data-product-archive data-id=v/);
    assert.doesNotMatch(vod, /<th>유형<\/th>|가용 \/ 전체 재고/);
    assert.doesNotMatch(search, /data-admin-order-toggle/);
    const move='/api/admin/shop/catalog/order/product%3Av?type=vod';
    assert.equal((await post(move,{position:1},'')).status,401);
    assert.equal((await post(move,{position:0})).status,400);
    assert.equal((await post(move,{targetId:'product:p',placement:'before'})).status,404);
    assert.equal((await post(move,{position:1})).status,200);
    const reordered=await (await get('/admin/shop?type=vod')).text();
    assert.ok(reordered.indexOf('VOD 검증') < reordered.indexOf('무료 강좌'));
    assert.equal((await post(move,{targetId:'course:f',placement:'after'})).status,200);
    const afterDrop=await (await get('/admin/shop?type=vod')).text();
    assert.ok(afterDrop.indexOf('VOD 검증') > afterDrop.indexOf('무료 강좌'));
    const allAfter=await (await get('/admin/shop')).text();
    assert.equal(allAfter.indexOf('배송 검증') < allAfter.indexOf('무료 강좌'), allHtml.indexOf('배송 검증') < allHtml.indexOf('무료 강좌'));
    assert.equal((await post('/api/admin/shop/products/v/archive',{})).status,200);
    assert.equal((await post('/api/admin/shop/products/v/archive',{})).status,200);
    assert.equal(sqlite.prepare("SELECT status FROM products WHERE id='v'").get()?.status,'archived');
    assert.ok(sqlite.prepare("SELECT 1 FROM course_products WHERE course_id='c' AND product_id='v'").get());
    const oldList=await get('/admin/lms');assert.equal(oldList.status,302);assert.equal(oldList.headers.get('location'),'/admin/shop?type=vod');
    const oldEditor=await get('/admin/shop/products/v');assert.equal(oldEditor.headers.get('location'),'/admin/lms/courses/c');
    const picker=await (await get('/admin/shop/products/new')).text();for(const type of ['vod','physical','digital','service'])assert.ok(picker.includes('/admin/shop/products/new?type='+type));
    const newVod=await get('/admin/shop/products/new?type=vod');assert.equal(newVod.headers.get('location'),'/admin/lms/courses/new');
    const editor=await (await get('/admin/lms/courses/new')).text();assert.ok(editor.includes('VOD 상품 등록'));assert.ok(editor.includes('/admin/shop?type=vod'));assert.match(editor,/<option value="paid" selected>/);
    const digital=await (await get('/admin/shop/products/new?type=digital')).text();assert.match(digital,/value="digital"\s+selected/);
    const service=await (await get('/admin/shop/products/new?type=service')).text();assert.match(service,/value="no_shipping"\s+selected/);
    sqlite.exec(`UPDATE site_settings SET setting_value='["dashboard","users","lms"]' WHERE setting_key='enabled_modules'`);
    assert.equal((await get('/admin/lms')).status,200);
    assert.equal((await get('/admin/shop')).status,404);
  }finally{close();}
});
