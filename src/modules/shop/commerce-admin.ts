import { Hono, type Context } from 'hono';
import { html } from 'hono/html';
import { bodyLimit } from 'hono/body-limit';
import { requireModulePage, requirePagePermission, requireEnabledModule, requireApiPermission } from '../../admin/access.ts';
import { adminLayout, adminListFilters, adminSearchField, formatDate } from '../../admin/ui.ts';
import { auditFor } from '../../admin/audit.ts';
import { isSameOrigin, randomHex } from '../../security.ts';
import { readJson } from '../../lib/validation.ts';
import { grantEnrollment } from '../lms/service.ts';
import { changeGrant } from '../lms/grants.ts';
import { periodInput } from '../lms/access.ts';
import { adminOrderInput, createAdminOrder } from './admin-orders.ts';
import { ENTRY_GRANTS_SQL, ENTRY_PRODUCTS_SQL, emptyEntryValues, entryValues, orderEntryBody, orderEntryErrors, type EntryErrors, type EntryGrant, type EntryProduct, type EntryValues } from './admin-order-entry.ts';
import { processCommerceAccessOutbox } from './entitlements.ts';
import type { AppEnv } from '../../types.ts';

type Member={id:string;name:string;email:string};
type Grant={id:string;course_id:string;title:string;name:string;email:string;source_type:string;source_id:string;starts_at:number|null;expires_at:number|null;status:string;order_number:string|null};
const localValue=(time:number|null)=>time===null?'':new Date(time+9*3600000).toISOString().slice(0,16);
const localTime=(value:unknown)=>typeof value==='string'&&/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(value)?Date.parse(value+':00+09:00'):value===''||value===undefined?null:NaN;
const dates=()=>html`<div class="field"><label>시작일시 · 한국시간<input type="datetime-local" name="starts_at"/></label><small>비우면 즉시 시작합니다.</small></div><div class="field"><label>종료일시 · 한국시간<input type="datetime-local" name="expires_at"/></label><small>비우면 강좌 기본 수강기간을 적용합니다.</small></div>`;
const commerceHeading=(title:string,description:string,actions:ReturnType<typeof html>)=>html`<div class="admin-page-heading"><div><h2>${title}</h2><p class="muted">${description}</p></div><div class="admin-heading-actions">${actions}</div></div>`;
const sourceLabels:Record<string,string>={order:'주문 구매',admin:'관리자 부여',free:'무료 등록',legacy:'기존 권한 이전'};

async function memberSearch(c:Context<AppEnv>){
  const q=(c.req.query('q')??'').trim().slice(0,100),userId=c.req.query('userId')??'';
  const members=q?await c.env.DB.prepare("SELECT id,name,email FROM users WHERE status='active' AND (name LIKE ? OR email LIKE ?) ORDER BY name,id LIMIT 20").bind('%'+q+'%','%'+q+'%').all<Member>():{results:[] as Member[]};
  const selected=/^[a-f0-9]{32}$/.test(userId)?await c.env.DB.prepare("SELECT id,name,email FROM users WHERE id=? AND status='active'").bind(userId).first<Member>():null;
  return {q,members:members.results,selected};
}
function memberPicker(path:string,q:string,members:Member[],selected:Member|null,canRegisterOrder:boolean) {
  return html`<section class="panel commerce-member-picker" aria-label="회원 찾기">
    <div class="commerce-member-toolbar">
      ${adminListFilters(path, adminSearchField('commerce-member-q',q,'회원 이름 또는 이메일','회원 검색'))}
      <nav class="commerce-member-links" aria-label="관련 관리 화면">
        <a href="/admin/lms/enrollments">수강 목록</a>
        ${canRegisterOrder ? html`<a href="/admin/shop/orders/new">수동 주문 등록</a>` : ''}
      </nav>
    </div>
    ${selected && !members.some(member=>member.id===selected.id) ? html`<div class="commerce-selected-member"><strong>${selected.name}</strong><span>${selected.email}</span><small>선택한 회원</small></div>` : ''}
    ${q ? html`<div class="commerce-member-results" aria-label="회원 검색 결과">${members.length ? members.map(member=>{
      const active=selected?.id===member.id;
      return html`<a href=${`${path}?q=${encodeURIComponent(q)}&userId=${member.id}`} aria-current=${active?'true':undefined}><strong>${member.name}</strong><span>${member.email}</span><small>${active?'선택한 회원':'선택'}</small></a>`;
    }) : html`<p class="muted">일치하는 활성 회원이 없습니다. 이름이나 이메일을 확인한 뒤 다시 검색하세요.</p>`}</div>` : ''}
  </section>`;
}

export function registerCommerceAdminPages(app:Hono<AppEnv>){
  app.use('/admin/shop/orders/new',bodyLimit({maxSize:16384}));
  app.use('/admin/lms/access',bodyLimit({maxSize:16384}));
  const orderEntryDenied=async(c:Context<AppEnv>)=>await requireModulePage(c,'shop')||await requireModulePage(c,'lms')||await requirePagePermission(c,'payments.manage')||await requirePagePermission(c,'enrollments.manage');
  const renderOrderEntry=async(c:Context<AppEnv>,member:{q:string;members:Member[];selected:Member|null},values:EntryValues,errors:EntryErrors,requestId:string,status:200|400|409=200)=>{
    const [products,grants]=await Promise.all([
      c.env.DB.prepare(ENTRY_PRODUCTS_SQL).all<EntryProduct>(),
      member.selected?c.env.DB.prepare(ENTRY_GRANTS_SQL).bind(member.selected.id,Date.now()).all<EntryGrant>():Promise.resolve({results:[] as EntryGrant[]}),
    ]);
    return c.html(adminLayout('수동 주문 등록',html`${commerceHeading('수동 주문 등록','외부에서 결제받았거나 무료로 제공한 수강권을 주문으로 기록하고 바로 지급합니다.',html`<a class="button ghost" href="/admin/shop/orders">주문 목록</a><a class="button ghost" href="/admin/lms/access">주문 없이 수강권 부여</a>`)}${orderEntryBody({...member,grants:grants.results,products:products.results,values,errors,requestId})}`,'/admin/shop/orders/new'),status);
  };
  app.get('/admin/shop/orders/new',async c=>{
    const denied=await orderEntryDenied(c);if(denied)return denied;
    return renderOrderEntry(c,await memberSearch(c),emptyEntryValues,{},randomHex(16));
  });
  app.post('/admin/shop/orders/new',async c=>{
    const denied=await orderEntryDenied(c);if(denied)return denied;
    if(!isSameOrigin(c))return c.text('요청 출처를 확인할 수 없습니다.',403);
    const data=await c.req.parseBody(),values=entryValues(data),userId=String(data.userId??''),requestId=String(data.requestId??'');
    const selected=/^[a-f0-9]{32}$/.test(userId)?await c.env.DB.prepare("SELECT id,name,email FROM users WHERE id=? AND status='active'").bind(userId).first<Member>():null;
    const member={q:'',members:[] as Member[],selected};
    const retry=(errors:EntryErrors,status:400|409,freshRequest=false)=>renderOrderEntry(c,member,values,errors,freshRequest||!/^[a-f0-9]{32}$/.test(requestId)?randomHex(16):requestId,status);
    const errors=orderEntryErrors(data);
    if(!selected&&!errors.member)errors.member='선택한 회원을 찾을 수 없습니다. 다시 검색해 선택하세요.';
    const input=adminOrderInput({...data,starts_at:localTime(data.starts_at),expires_at:localTime(data.expires_at)});
    if(Object.keys(errors).length||!input)return retry(Object.keys(errors).length?errors:{form:'입력값을 다시 확인하세요.'},400);
    const result=await createAdminOrder(c.env.DB,c.env.DATA_ENCRYPTION_KEY,input,c.get('adminActor').username);
    if(!result.body.ok)return result.status===409?retry({form:result.body.message??'이미 처리된 요청입니다.'},409,true):retry({product:result.body.message??'주문을 등록할 수 없습니다.'},400);
    await processCommerceAccessOutbox(c.env);
    await auditFor(c,'order.admin-create','order',result.body.id!,{entryType:input.entryType}).run();
    return c.redirect(`/admin/shop/orders/${result.body.id}`,303);
  });
  app.get('/admin/lms/access',async c=>{
    const denied=await requireModulePage(c,'lms')||await requirePagePermission(c,'enrollments.manage');if(denied)return denied;
    const {q,members,selected}=await memberSearch(c);
    const courses=selected ? (await c.env.DB.prepare("SELECT id,title FROM courses WHERE status!='archived' ORDER BY title LIMIT 500").all<{id:string;title:string}>()).results : [];
    const grants=selected?await c.env.DB.prepare(`SELECT g.*,c.title,u.name,u.email,o.order_number FROM course_access_grants g JOIN courses c ON c.id=g.course_id JOIN users u ON u.id=g.user_id LEFT JOIN order_items i ON g.source_type='order' AND i.id=g.source_id LEFT JOIN orders o ON o.id=i.order_id WHERE g.user_id=? ORDER BY g.created_at DESC,g.id LIMIT 200`).bind(selected.id).all<Grant>():{results:[] as Grant[]};
    const saved=c.req.query('saved')==='1';
    const canRegisterOrder=!(await orderEntryDenied(c));
    return c.html(adminLayout('수강 권한 관리',html`<header class="admin-page-heading"><div><h2>수강 권한 관리</h2><p>회원을 선택해 수강권을 부여하거나 기존 권한을 관리하세요.</p></div></header>${saved?html`<p class="notice" role="status">수강 권한을 저장했습니다.</p>`:''}<div class="commerce-workspace ${selected?'has-member':'is-selecting'}">${memberPicker('/admin/lms/access',q,members,selected,canRegisterOrder)}${selected?html`<section class="panel commerce-entry-panel" aria-labelledby="commerce-grant-title"><div class="panel-heading"><h3 id="commerce-grant-title">수강권 직접 부여</h3><p>주문 기록 없이 수강권을 지급합니다.</p></div>${courses.length?html`<form method="post" action="/admin/lms/access"><input type="hidden" name="action" value="grant"/><input type="hidden" name="requestId" value="${randomHex(16)}"/><input type="hidden" name="userId" value="${selected.id}"/><div class="field"><label>강좌<select name="courseId" required><option value="">강좌 선택</option>${courses.map(course=>html`<option value="${course.id}">${course.title}</option>`)}</select></label></div><div class="field-grid">${dates()}</div><div class="field"><label>부여 사유<input name="reason" required minlength="2" maxlength="500"/></label></div><button class="button">수강권 부여</button></form>`:html`<p class="muted commerce-entry-empty">부여할 수 있는 강좌가 없습니다.</p>`}</section>`: ''}</div>${selected?html`<section class="panel commerce-grants"><div class="panel-heading"><div><h3>${selected.name}님의 권한</h3><p>전액 환불 시 해당 주문 권한이 자동으로 회수됩니다. 부분 환불 시 권한을 확인해 조정하세요.</p></div><span class="panel-count">${grants.results.length}건</span></div>${grants.results.length?grants.results.map(g=>html`<article class="commerce-grant"><div class="commerce-grant-heading"><div><strong>${g.title}</strong><small>${sourceLabels[g.source_type]??g.source_type}${g.order_number?' · '+g.order_number:''}</small></div><span class="${`publish-state ${g.status==='active'?'on':'off'}`}">${g.status==='revoked'?'회수됨':g.starts_at&&g.starts_at>Date.now()?'시작 전':g.expires_at&&g.expires_at<=Date.now()?'기간 만료':'유효'}</span></div><p class="muted">${g.starts_at?formatDate(g.starts_at):'즉시 시작'} ~ ${g.expires_at?formatDate(g.expires_at):'기간 제한 없음'}</p><details><summary>기간 변경·권한 회수</summary><form method="post" action="/admin/lms/access"><input type="hidden" name="action" value="update"/><input type="hidden" name="grantId" value="${g.id}"/><input type="hidden" name="userId" value="${selected.id}"/><div class="field-grid"><div class="field"><label>시작일시 · 한국시간<input type="datetime-local" name="starts_at" value="${localValue(g.starts_at)}"/></label></div><div class="field"><label>종료일시 · 한국시간<input type="datetime-local" name="expires_at" value="${localValue(g.expires_at)}"/></label><small>비우면 기간 제한이 없습니다.</small></div><div class="field"><label>권한 상태<select name="status"><option value="active" ${g.status==='active'?html` selected`:''}>유효</option><option value="revoked" ${g.status==='revoked'?html` selected`:''}>회수</option></select></label></div><div class="field"><label>변경 사유<input name="reason" required minlength="2" maxlength="500"/></label></div></div><button class="button secondary">권한 저장</button></form></details></article>`):html`<div class="empty">부여된 수강권이 없습니다.</div>`}</section>`:''}`,'/admin/lms/access'));
  });
  app.post('/admin/lms/access',async c=>{
    const denied=await requireModulePage(c,'lms')||await requirePagePermission(c,'enrollments.manage');if(denied)return denied;
    if(!isSameOrigin(c))return c.text('요청 출처를 확인할 수 없습니다.',403);
    const data=await c.req.parseBody(),userId=String(data.userId??''),reason=String(data.reason??'').trim();
    const period=periodInput(localTime(data.starts_at),localTime(data.expires_at));
    if(!/^[a-f0-9]{32}$/.test(userId)||reason.length<2||reason.length>500||!period)return c.text('회원, 기간과 사유를 확인하세요.',400);
    if(data.action==='grant'){
      const courseId=String(data.courseId??''),requestId=String(data.requestId??'');
      const user=await c.env.DB.prepare("SELECT id FROM users WHERE id=? AND status='active'").bind(userId).first();
      const course=await c.env.DB.prepare("SELECT id,duration_days FROM courses WHERE id=? AND status!='archived'").bind(courseId).first<{id:string;duration_days:number|null}>();
      if(!user||!course||!/^[a-f0-9]{32}$/.test(requestId))return c.text('유효한 회원과 강좌를 선택하세요.',400);
      const startsAt=period.startsAt??Date.now(),expiresAt=period.expiresAt??(course.duration_days?startsAt+course.duration_days*86400000:null);
      if(!periodInput(startsAt,expiresAt))return c.text('종료일시는 시작일시 이후로 입력하세요.',400);
      const result=await grantEnrollment(c.env.DB,userId,course.id,'admin',requestId,c.get('adminActor').username,null,course.duration_days,{startsAt,expiresAt});
      if(result.created)await auditFor(c,'enrollment.grant','enrollment',result.id,{reason,courseId}).run();
    }else if(data.action==='update'){
      const grantId=String(data.grantId??''),status=String(data.status??'');
      if(!['active','revoked'].includes(status))return c.text('권한 상태를 확인하세요.',400);
      const grant=await c.env.DB.prepare('SELECT id FROM course_access_grants WHERE id=? AND user_id=?').bind(grantId,userId).first();if(!grant)return c.notFound();
      const result=await changeGrant(c.env.DB,grantId,c.get('adminActor').username,reason,period.startsAt,period.expiresAt,status as 'active'|'revoked');
      if(result.status!==200)return c.text('기간과 변경 사유를 확인하세요.',400);
      await auditFor(c,'enrollment.grant-update','course_access_grant',grantId,{reason,status}).run();
    }else return c.text('처리 항목을 확인하세요.',400);
    return c.redirect(`/admin/lms/access?userId=${userId}&saved=1`,303);
  });
}

export function registerCommerceAdminApi(app:Hono<AppEnv>){
  const entryApiDenied=(c:Context<AppEnv>)=>requireEnabledModule(c,'shop')||requireEnabledModule(c,'lms')||requireApiPermission(c,'payments.manage')||requireApiPermission(c,'enrollments.manage');
  app.get('/api/admin/commerce/members',async c=>{
    const denied=entryApiDenied(c);if(denied)return denied;
    const {members}=await memberSearch(c);
    return c.json({members});
  });
  app.get('/api/admin/commerce/members/:id',async c=>{
    const denied=entryApiDenied(c);if(denied)return denied;
    const id=c.req.param('id');if(!/^[a-f0-9]{32}$/.test(id))return c.json({error:'invalid_member'},400);
    const member=await c.env.DB.prepare("SELECT id,name,email FROM users WHERE id=? AND status='active'").bind(id).first<Member>();
    if(!member)return c.json({error:'member_not_found',message:'활성 회원을 찾을 수 없습니다.'},404);
    const grants=await c.env.DB.prepare(ENTRY_GRANTS_SQL).bind(id,Date.now()).all<EntryGrant>();
    return c.json({member,grants:grants.results.map(g=>({courseId:g.course_id,title:g.title,startsAt:g.starts_at,expiresAt:g.expires_at}))});
  });
  app.post('/api/admin/shop/admin-orders',async c=>{
    const denied=requireEnabledModule(c,'shop')||requireEnabledModule(c,'lms')||requireApiPermission(c,'payments.manage')||requireApiPermission(c,'enrollments.manage');if(denied)return denied;
    const input=adminOrderInput(await readJson(c.req));if(!input)return c.json({error:'invalid_input'},400);
    const result=await createAdminOrder(c.env.DB,c.env.DATA_ENCRYPTION_KEY,input,c.get('adminActor').username);
    if(result.body.ok)await processCommerceAccessOutbox(c.env);
    return c.json(result.body,result.status as 200|201|400|409);
  });
}
