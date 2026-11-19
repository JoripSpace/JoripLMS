import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync,readdirSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { randomBytes } from 'node:crypto';
import worker from '../src/index.ts';

test('board reorder requires permission and changes public order', async()=>{
 const sql=new DatabaseSync(':memory:');
 for(const file of readdirSync('migrations').filter(f=>f.endsWith('.sql')).sort()) sql.exec(readFileSync('migrations/'+file,'utf8'));
 const db={prepare(query:string){let values:any[]=[];return {bind(...args:any[]){values=args;return this},async first(){return sql.prepare(query).get(...values)||null},async all(){return {success:true,results:sql.prepare(query).all(...values)}},execute(){const r=sql.prepare(query).run(...values);return {success:true,meta:{changes:Number(r.changes),last_row_id:Number(r.lastInsertRowid)}}},async run(){return this.execute()}}},async batch(statements:any[]){sql.exec('BEGIN');try{const results=statements.map(s=>s.execute());sql.exec('COMMIT');return results}catch(e){sql.exec('ROLLBACK');throw e}}};
 const objects=new Map<string,Uint8Array>();
 const storage={async get(key:string){const data=objects.get(key);return data?{async arrayBuffer(){return data}}:null},async put(key:string,data:Uint8Array){objects.set(key,data)},async delete(key:string){objects.delete(key)}};
 const env:any={DB:db,STORAGE:storage,SESSION_HASH_SALT:randomBytes(32).toString('hex'),DATA_ENCRYPTION_KEY:randomBytes(32).toString('hex')};
 const origin='https://cms.example.test';
 const request=(path:string,method='GET',body?:unknown,cookie='')=>worker.request(origin+path,{method,headers:{Origin:origin,'Content-Type':'application/json',...(cookie?{Cookie:cookie}:{})},...(body===undefined?{}:{body:JSON.stringify(body)})},env);
 try {
  const password=randomBytes(24).toString('hex');
  const setup=await request('/api/admin/setup','POST',{username:'first-admin',displayName:'관리자',password,passwordConfirm:password});
  assert.equal(setup.status,200);const cookie=setup.headers.get('set-cookie')!.split(';')[0];
  assert.equal((await request('/api/admin/onboarding','POST',{displayName:'관리자',modules:['users','posts','media','operations']},cookie)).status,200);
  assert.equal((await request('/api/admin/boards','POST',{slug:'reorder-test',name:'자료',description:'자료'},cookie)).status,201);
  const ids:number[]=[];
  for(const title of ['First','Second','Third']){const res=await request('/api/admin/boards/reorder-test/posts','POST',{title,body:'내용',status:'published'},cookie);assert.equal(res.status,201,await res.clone().text());ids.push((await res.json() as any).id)}
  const path='/api/admin/boards/reorder-test/posts/'+ids[0]+'/move';
  assert.equal((await request(path,'POST',{direction:'up'})).status,401);
  assert.equal((await request(path,'POST',{direction:'bad'},cookie)).status,400);
  const before=await (await request('/api/cms/v1/boards/reorder-test/posts')).json() as any;
  const last=before.data.at(-1).id;
  const moved=await request('/api/admin/boards/reorder-test/posts/'+last+'/move','POST',{direction:'up'},cookie);assert.equal(moved.status,200,await moved.clone().text());
  const after=await (await request('/api/cms/v1/boards/reorder-test/posts')).json() as any;
  assert.equal(after.data.at(-2).id,last);
  assert.equal(sql.prepare("SELECT default_sort FROM boards WHERE slug='reorder-test'").get()?.default_sort,'display_asc');

  assert.equal((await request(path,'POST',{position:0},cookie)).status,400);
  assert.equal((await request(path,'POST',{position:99},cookie)).status,400);
  assert.equal((await request(path,'POST',{targetId:99999,placement:'before'},cookie)).status,400);
  assert.equal((await request(path,'POST',{position:1},cookie)).status,200);
  let publicList=await (await request('/api/cms/v1/boards/reorder-test/posts?pageSize=1&page=1')).json() as any;
  assert.equal(publicList.data[0].id,ids[0]);
  assert.equal((await request('/api/admin/boards/reorder-test/posts/'+ids[2]+'/move','POST',{position:3},cookie)).status,200);
  assert.equal((await request(path,'POST',{targetId:ids[2],placement:'after'},cookie)).status,200);
  publicList=await (await request('/api/cms/v1/boards/reorder-test/posts?pageSize=1&page=3')).json() as any;
  assert.equal(publicList.data[0].id,ids[0]);
  const adminHtml=await (await request('/admin/boards/reorder-test','GET',undefined,cookie)).text();
  assert.match(adminHtml,/data-admin-order-toggle aria-pressed="false">순서 편집/);
  assert.match(adminHtml,/data-admin-order-status role="status"/);
  assert.match(adminHtml,/draggable="true"/);
  assert.match(adminHtml,/data-admin-order-save/);
  assert.match(adminHtml,/data-board-post-copy/);
  assert.match(adminHtml,/data-board-post-delete/);
  sql.prepare("INSERT INTO board_fields(id,board_slug,field_key,field_label,field_type,created_at,updated_at) VALUES('field-copy','reorder-test','year','연도','number',1,1)").run();
  sql.prepare("INSERT INTO post_field_values(post_id,field_id,value_text,updated_at) VALUES(?,'field-copy','2027',1)").run(ids[0]);
  objects.set('site/attachments/original.pdf',new Uint8Array([1,2,3]));
  sql.prepare("INSERT INTO post_attachments(id,post_id,storage_key,original_name,mime_type,file_size,sha256,uploaded_by,created_at) VALUES('original',?,'site/attachments/original.pdf','file.pdf','application/pdf',3,'abc','admin',1)").run(ids[0]);
  sql.prepare("UPDATE posts SET body='<a href=\"/media/attachments/original\">file</a>' WHERE id=?").run(ids[0]);
  const copyPath='/api/admin/boards/reorder-test/posts/'+ids[0]+'/copy';
  assert.equal((await request(copyPath,'POST',{},'')).status,401);
  objects.delete('site/attachments/original.pdf');
  const beforeMissing=sql.prepare("SELECT COUNT(*) n FROM posts WHERE board='reorder-test'").get()?.n;
  assert.equal((await request(copyPath,'POST',{},cookie)).status,500);
  assert.equal(sql.prepare("SELECT COUNT(*) n FROM posts WHERE board='reorder-test'").get()?.n,beforeMissing);
  objects.set('site/attachments/original.pdf',new Uint8Array([1,2,3]));
  const copied=await request(copyPath,'POST',{},cookie);
  assert.equal(copied.status,201,await copied.clone().text());
  const copyId=(await copied.json() as any).id;
  const copy=sql.prepare('SELECT status,published,title,body FROM posts WHERE id=?').get(copyId) as any;
  assert.equal(copy.status,'draft');assert.equal(copy.published,0);assert.match(copy.title,/복사/);assert.equal(sql.prepare("SELECT value_text FROM post_field_values WHERE post_id=? AND field_id='field-copy'").get(copyId)?.value_text,'2027');const copiedFile=sql.prepare('SELECT id,storage_key FROM post_attachments WHERE post_id=?').get(copyId) as any;assert.ok(copiedFile);assert.notEqual(copiedFile.storage_key,'site/attachments/original.pdf');assert.match(copy.body,new RegExp(copiedFile.id));assert.ok(objects.has(copiedFile.storage_key));
  assert.equal((await request('/api/admin/boards/reorder-test/posts/'+copyId,'DELETE',{},cookie)).status,200);
  assert.equal(sql.prepare('SELECT deleted_at FROM posts WHERE id=?').get(ids[0])?.deleted_at,null);

 } finally {sql.close()}
});
