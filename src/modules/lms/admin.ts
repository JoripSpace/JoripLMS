import { courseSalePlan } from './sales.ts';
import { Hono, type Context } from 'hono';
import { html } from 'hono/html';
import { bodyLimit } from 'hono/body-limit';
import { auditFor } from '../../admin/audit.ts';
import { requireEnabledModule, requireModulePage, requireApiPermission, requirePagePermission } from '../../admin/access.ts';
import { cloudflareStreamSignedEmbed, validateCloudflareStreamSigningKey, videoEmbed, videoProviderFor, type CloudflareStreamSigningKey, type VideoProvider } from '../../cms/video.ts';
import { courseCatalogHref } from '../../admin/modules.ts';
import { hasPermission } from '../../admin/permissions.ts';
import { syncMediaUsage } from '../../admin/media.ts';
import { registerLmsAssessmentAdminPages } from './assessment-admin.ts';
import { registerLmsLearningAdminPages } from './learning-admin.ts';
import { integerValue, optionalTextValue, readJson, requiredText, slugValue } from '../../lib/validation.ts';
import { decryptJson, encryptJson, isSameOrigin, randomHex } from '../../security.ts';
import { adminDrawer, adminLayout, adminListFilters, adminListHeading, adminSearchField, adminToggle, formatDate, pagination, renderAdminPage, richDocumentEditor } from '../../admin/ui.ts';
import type { AppEnv } from '../../types.ts';
import { siteConfig } from '../../site-config.ts';
import { grantEnrollment, setEnrollmentStatus, setEnrollmentPeriod } from './service.ts';

type CourseRow={id:string;slug:string;title:string;description:string;status:'draft'|'published'|'archived';access_type:'free'|'paid';image_key:string|null;created_at:number;updated_at:number;lesson_count?:number;enrollment_count?:number;subject?:string;level?:string;instructor?:string;duration_days?:number|null;price_label?:string;product_price?:number;product_status?:string};
type LessonRow={id:string;course_id:string;title:string;content:string;sort_order:number;status:'draft'|'published';archived:number;is_required:number;video_url?:string;duration_seconds?:number;is_preview?:number;created_at:number;updated_at:number};
const courseStatusLabels={draft:'임시저장',published:'공개',archived:'보관'} as const;
const lmsVideoProviders:readonly VideoProvider[]=(siteConfig as typeof siteConfig & {lmsVideoProviders?:readonly VideoProvider[]}).lmsVideoProviders??['youtube','vimeo'];
const CLOUDFLARE_STREAM_SETTING_KEY='lms_cloudflare_stream_signing';
const videoProviderLabels:Record<VideoProvider,string>={'youtube':'YouTube','vimeo':'Vimeo','cloudflare-stream':'Cloudflare Stream'};
const videoProviderFieldName=(provider:VideoProvider)=>`video_${provider.replaceAll('-','_')}_url`;

export function coursesPage(items:CourseRow[],page:number,total:number,pageSize:number,search='',access='') {
  const filtered=Boolean(search||access);
  return adminLayout('강좌 관리',html`
    ${adminListHeading('강좌 관리','강좌를 만들고 영상·차시, 수강 방식과 판매 조건을 관리합니다.',total,html`<a class="button" href="/admin/lms/courses/new">강좌 등록</a>${lmsVideoProviders.includes('cloudflare-stream')?html`<a class="button ghost" href="/admin/lms/video-settings">영상 설정</a>`:''}`)}
    <section class="panel admin-list-panel">
      ${adminListFilters('/admin/lms',adminSearchField('course-search',search,'강좌명 또는 주소','강좌 검색'), html`<select name="access" aria-label="수강 방식"><option value="">모든 수강 방식</option><option value="free"${access==='free'?html` selected`:''}>무료 수강</option><option value="paid"${access==='paid'?html` selected`:''}>유료 판매</option></select>`,filtered?'/admin/lms':'')}
      ${items.length?html`<div class="admin-table-wrap"><table class="admin-table">
        <thead><tr><th>강좌</th><th>공개 상태</th><th>수강 방식·판매</th><th>수강생</th><th>영상·차시</th><th>동작</th></tr></thead>
        <tbody>${items.map(item=>{
          const href='/admin/lms/courses/'+item.id;
          const lessonCount=item.lesson_count??0;
          return html`<tr>
            <td data-label="강좌"><a class="table-title" href=${href}><strong>${item.title}</strong><small>/${item.slug}</small></a></td>
            <td data-label="공개 상태"><span class=${'publish-state '+(item.status==='published'?'on':'off')}>${courseStatusLabels[item.status]}</span></td>
            <td data-label="수강 방식·판매">${item.access_type==='free'?'무료 수강':item.product_price==null?'판매 미설정':html`${item.product_price.toLocaleString('ko-KR')}원 · ${item.product_status==='active'?'판매 중':item.product_status==='archived'?'판매 종료':'판매 준비'}`}</td>
            <td data-label="수강생">${item.enrollment_count??0}명</td>
            <td data-label="영상·차시"><a class="table-action" href=${href+'?tab=lessons'}>${lessonCount?lessonCount+'개 차시 보기':'차시 추가'}</a></td>
            <td data-label="동작"><div class="table-row-actions"><a class="table-action" href=${href}>편집</a><button class="table-action danger" type="button" data-course-delete data-id="${item.id}" data-title="${item.title}" data-lessons="${lessonCount}" data-enrollments="${item.enrollment_count??0}">삭제</button></div></td>
          </tr>`;
        })}</tbody>
      </table></div>`:html`<div class="empty admin-empty"><strong>${filtered?'검색 조건에 맞는 강좌가 없습니다.':'등록된 강좌가 없습니다.'}</strong><p>${filtered?'검색어나 수강 방식 필터를 바꿔보세요.':'강좌를 등록하면 영상과 차시를 추가할 수 있습니다.'}</p></div>`}
      ${pagination('/admin/lms',{page,total,pageSize,q:search,access})}
    </section>`,'/admin/lms');
}

async function readCloudflareStreamSigningKey(db:D1Database,encryptionKey:string):Promise<CloudflareStreamSigningKey|null>{
  const row=await db.prepare('SELECT setting_value FROM site_settings WHERE setting_key=?').bind(CLOUDFLARE_STREAM_SETTING_KEY).first<{setting_value:string}>();
  if(!row?.setting_value)return null;
  try{
    const settings=await decryptJson<CloudflareStreamSigningKey>(row.setting_value,encryptionKey);
    return await validateCloudflareStreamSigningKey(settings.keyId,settings.jwk)?settings:null;
  }catch{return null;}
}

function cloudflareStreamSettingsPage(settings:CloudflareStreamSigningKey|null,status:string){
  const statusMessage=status==='saved'?'Cloudflare Stream 서명 키를 저장했습니다.':status==='cleared'?'저장된 서명 키를 삭제했습니다.':status==='invalid'?'키 ID와 개인 JWK를 확인해 주세요. Cloudflare에서 같은 서명 키로 받은 값을 입력해야 합니다.':'';
  return adminLayout('영상 설정',html`<div class="admin-page admin-lms-video-settings"><div class="admin-breadcrumb"><a href="/admin/lms">강좌 관리</a><span>/</span><span>영상 설정</span></div><div class="admin-page-heading"><div><h2>영상 설정</h2><p class="muted">Cloudflare Stream 영상을 재생할 때 사용할 서명 키를 관리합니다.</p></div><a class="button ghost small" href="/admin/lms">강좌 목록</a></div>
    <section class="panel editor-panel"><div class="panel-heading"><div><h3>Cloudflare Stream</h3><p class="muted">상태: <strong>${settings?'서명 키 등록됨':'설정 필요'}</strong></p></div></div>
      ${statusMessage?html`<p class="form-message" role="status">${statusMessage}</p>`:''}
      <p class="muted">Cloudflare Stream에서 서명 키를 만든 뒤 키 ID와 base64 JWK를 입력하세요. 개인 키는 암호화해 저장하며 다시 표시하지 않습니다. 기존 키를 유지하려면 개인 JWK를 비워 두세요.</p>
      <form id="stream-settings-form" method="post" action="/admin/lms/video-settings"><input type="hidden" name="action" value="save"/><div class="field-grid admin-settings-grid"><div class="field"><label for="stream-key-id">서명 키 ID</label><input id="stream-key-id" name="keyId" value=${settings?.keyId??''} maxlength="128" autocomplete="off" required/></div><div class="field"><label for="stream-key-jwk">개인 JWK</label><textarea id="stream-key-jwk" name="jwk" maxlength="12000" rows="4" autocomplete="off" placeholder="Cloudflare에서 받은 base64 JWK를 붙여넣으세요"></textarea><small>입력한 키는 서버에서 검증하고 암호화해 저장합니다.</small></div></div><div class="form-actions"><button class="button" type="submit">서명 키 저장</button></div></form>
      ${settings?html`<form class="form-actions" method="post" action="/admin/lms/video-settings"><input type="hidden" name="action" value="clear"/><button class="button ghost small" type="submit">서명 키 삭제</button></form>`:''}
    </section>
    <section class="panel editor-panel"><h3>Cloudflare에서 준비할 항목</h3><ol class="admin-instruction-list"><li>Stream 설정에서 서명 키를 생성하고 키 ID와 base64 JWK를 안전하게 복사합니다.</li><li>재생할 각 영상에서 <code>Require signed URLs</code>를 켭니다. 이 설정이 꺼져 있으면 원본 영상 ID로도 공개 재생될 수 있습니다.</li><li>차시 편집에서 <code>Cloudflare Stream</code>을 선택하고 iframe 주소를 붙여넣습니다.</li></ol><a class="table-action" href="https://developers.cloudflare.com/stream/viewing-videos/securing-your-stream/" target="_blank" rel="noopener">Cloudflare Stream 서명 URL 안내</a></section>
  </div>`,'/admin/lms');
}

export function courseEditorPage(item?:CourseRow,lessons:LessonRow[]=[],products:Array<{id:string;name:string}>=[],linkedProductId='',requestedTab='basic',created=false,canSell=false,fromShop=false,freeFromShop=false){
  const editing=Boolean(item),formId='course-editor-form';
  const listHref=fromShop?courseCatalogHref:'/admin/lms';
  const listLabel=fromShop?'상품 목록':'강좌 목록';
  const newCourseFromShop=fromShop&&!editing;
  const newVod=newCourseFromShop&&!freeFromShop;
  const createTitle=newCourseFromShop?(newVod?'VOD 강좌 등록':'무료 강좌 등록'):'강좌 등록';
  const paid=newVod||item?.access_type==='paid';
  const tabs=[['basic','강좌 정보'],['lessons','영상·차시'],['access','수강·판매 설정'],['image','대표 이미지'],['students','수강생']];
  const activeTab=tabs.some(([id])=>id===requestedTab)?requestedTab:'basic';
  const settingsTab=!editing||['basic','access','image'].includes(activeTab);
  const panel=(id:string)=>editing?html`role="tabpanel" aria-labelledby=${'course-tab-'+id} data-course-panel=${id}${activeTab===id?'':html` hidden`}`:'';
  const imageFields=html`<div class="image-preview-box ${item?.image_key?'':'is-empty'}" data-image-preview>${item?.image_key?html`<img class="image-preview" src=${`/media/${item.image_key}`} alt="현재 강좌 이미지"/>`:''}<span class="image-preview-empty">대표 이미지 없음</span></div>
    <div class="field upload-field"><label for="course-file">이미지 파일</label><div class="upload-row"><input id="course-file" type="file" accept="image/jpeg,image/png,image/webp" data-image-file/><button class="button ghost small" type="button" data-image-upload>업로드</button></div></div>
    <div class="field"><label for="course-image">이미지 키</label><input id="course-image" name="image_key" value="${item?.image_key??''}"/></div>`;
  return adminLayout(editing?'강좌 편집':createTitle,html`<div class="course-editor-shell ${editing?'':'course-create-shell'}" data-course-editor>
    <div class="admin-breadcrumb"><a href="${listHref}">${listLabel}</a><span>/</span>${newVod?html`<a href="/admin/shop/products/new">상품 등록</a><span>/</span>`:''}<span>${editing?item?.title:createTitle}</span></div>
    <div class="admin-editor-heading"><div><h2>${editing?item?.title:createTitle}</h2>${editing?'':html`<p>${newVod?'강좌 정보와 판매 가격을 저장한 뒤 영상을 추가합니다.':newCourseFromShop?'강좌 정보를 저장한 뒤 영상을 추가합니다.':'강좌 정보와 수강 방식을 저장한 뒤 영상을 추가합니다.'}</p>`}</div>${editing?html`<div class="admin-editor-heading-actions">${!fromShop&&paid&&linkedProductId&&canSell?html`<a class="button ghost" href="${'/admin/shop?product='+encodeURIComponent(linkedProductId)}">상품 목록에서 보기</a>`: ''}<button class="button" type="submit" form=${formId} data-course-save${settingsTab?'':html` hidden`}>변경사항 저장</button></div>`:''}</div>
    ${created?html`<span data-course-created hidden></span>`:''}
    ${editing?html`<nav class="course-editor-tabs" role="tablist" aria-label="강좌 편집 항목">${tabs.map(([id,label])=>html`<button id=${`course-tab-${id}`} type="button" role="tab" data-course-tab=${id} aria-controls=${`course-panel-${id}`} aria-selected=${activeTab===id?'true':'false'} tabindex=${activeTab===id?'0':'-1'}>${label}</button>`)}</nav>`:''}
    <form id=${formId} class="admin-editor-form course-settings-form" data-course-form data-course-settings-form${fromShop?html` data-course-from-shop`:''} data-id="${item?.id??''}"${settingsTab?'':html` hidden`}>
      <div class="form-message admin-editor-top-message" data-form-message role="status" aria-live="polite"></div>
      <section class="panel editor-panel course-editor-panel" id="course-panel-basic" ${panel('basic')}>
        <div class="panel-heading"><h3>강좌 정보</h3></div>
        <div class="field"><label for="course-title">강좌명</label><input id="course-title" name="title" value="${item?.title??''}" maxlength="150" placeholder="강좌명을 입력하세요" required/></div>
        <div class="field"><label for="course-description">강좌 설명</label><textarea id="course-description" name="description" maxlength="10000" placeholder="강좌 설명을 입력하세요">${item?.description??''}</textarea></div>
        <div class="field"><label for="course-slug">강좌 주소 (영문)</label><input id="course-slug" name="slug" value="${item?.slug??''}" pattern="[a-z0-9-]+" placeholder="예: sat-reading-basic"${editing?html` required`:''}/><small>사이트의 /courses/강좌주소 에 쓰입니다. 영문 소문자, 숫자, 하이픈만 쓸 수 있습니다.${editing?'':' 비워 두면 강좌명으로 자동 생성합니다.'}</small></div>
        ${editing?html`<div class="course-editor-danger-actions"><button class="button danger small" type="button" data-course-delete data-id="${item!.id}" data-title="${item!.title}" data-lessons="${String(lessons.length)}" data-redirect="${listHref}">강좌 삭제</button></div>`:''}
      </section>
      <section class="panel editor-panel course-editor-panel" id="course-panel-access" ${panel('access')}>
        <div class="panel-heading"><h3>수강·판매 설정</h3></div>
        <div class="field-grid">
        ${newCourseFromShop?html`<input type="hidden" name="access_type" value="${newVod?'paid':'free'}"/>`:html`<div class="field"><label for="course-access">수강 방식</label><select id="course-access" name="access_type" required>${!editing&&canSell?html`<option value="" selected disabled>수강 방식 선택</option>`:''}<option value="free"${!paid&&(editing||!canSell)?html` selected`:''}>무료 수강</option>${canSell||paid?html`<option value="paid"${paid?html` selected`:''}>유료 판매</option>`:''}</select>${canSell?html`<small>유료 강좌를 저장하면 판매 상품도 함께 등록됩니다.</small>`: ''}</div>`}
        <div class="field"><label for="course-status">강좌 공개 상태</label><select id="course-status" name="status">${Object.entries(courseStatusLabels).map(([value,label])=>html`<option value=${value}${(item?.status??'draft')===value?html` selected`:''}>${label}</option>`)}</select></div>
        <div class="field full course-sale-fields" data-course-sale-fields${paid?'':html` hidden`}><div class="field-grid"><div class="field"><label for="course-sale-price">판매 가격 (원)</label><input id="course-sale-price" name="sale_price" type="number" min="0" max="1000000000" value="${newVod?'':String(item?.product_price??0)}"${newVod?html` required`:''}/></div><div class="field"><label for="course-sale-status">판매 상태</label><select id="course-sale-status" name="sale_status"><option value="draft"${item?.product_status==='draft'||!item?.product_status?html` selected`:''}>판매 준비</option><option value="active"${item?.product_status==='active'?html` selected`:''}>판매 중</option><option value="archived"${item?.product_status==='archived'?html` selected`:''}>판매 종료</option></select></div></div><details><summary>기존 상품·패키지에 연결</summary><div class="field"><label for="course-product">연결할 판매 상품</label><select id="course-product" name="product_id"><option value="">이 강좌의 상품을 자동 생성</option>${products.map(product=>html`<option value=${product.id}${linkedProductId===product.id?html` selected`:''}>${product.name}</option>`)}</select><small>여러 강좌를 같은 상품에 연결하면 패키지가 됩니다. 위 가격·판매 상태는 연결된 상품 전체에 적용됩니다.</small></div></details></div>${courseExtraFields(item)}</div>
      </section>
      ${editing?html`<section class="panel editor-panel course-editor-panel image-panel" id="course-panel-image" ${panel('image')}>
        <div class="panel-heading"><h3>대표 이미지</h3></div>${imageFields}
      </section>`:html`<details class="panel editor-panel course-editor-panel course-create-optional"><summary>대표 이미지 추가 (선택)</summary><div>${imageFields}</div></details>`}
      ${editing?'':html`<div class="course-create-actions"><button class="button" type="submit">저장하고 차시 추가</button></div>`}
    </form>
    ${editing?html`<section class="panel editor-panel course-editor-panel course-lessons-panel" id="course-panel-lessons" role="tabpanel" aria-labelledby="course-tab-lessons" data-course-panel="lessons"${activeTab==='lessons'?'':html` hidden`}><div class="panel-heading"><div><h3>차시 구성</h3><p class="muted">차시를 펼쳐 편집하세요. 숫자가 작은 차시부터 표시됩니다.</p></div><span class="panel-count">${lessons.length}개</span></div><div class="lesson-list">${lessons.map(lesson=>lessonForm(item!.id,lesson))}</div>${lessonForm(item!.id,undefined,!lessons.length)}</section>
    <section class="panel editor-panel course-editor-panel" id="course-panel-students" role="tabpanel" aria-labelledby="course-tab-students" data-course-panel="students"${activeTab==='students'?'':html` hidden`}><div class="panel-heading"><div><h3>수강생 관리</h3><p class="muted">회원 검색으로 수강권을 부여하고 구매 출처별 기간을 관리합니다.</p></div></div><div class="form-actions"><a class="button" href="/admin/lms/access">수강 권한 관리</a><a class="button ghost" href=${`/admin/lms/courses/${item!.id}/enrollments`}>진도·수강 현황</a>${canSell?html`<a class="button ghost" href="/admin/shop/orders/new">수동 주문 등록</a>`: ''}</div></section>`:''}
  </div>`,fromShop?'/admin/shop':item?`/admin/lms/courses/${item.id}`:'/admin/lms/courses/new');
}


function lessonForm(courseId:string,item?:LessonRow,open=false){
  const editorId='lesson-content-'+(item?.id??'new');
  const detectedProvider=videoProviderFor(item?.video_url??'');
  const selectedProvider=detectedProvider&&lmsVideoProviders.includes(detectedProvider)?detectedProvider:'none';
  return html`<details class="lesson-item"${open?html` open`:''}>
    <summary><div><strong>${item ? `${item.sort_order}. ${item.title}` : '새 차시 추가'}</strong><small>${item ? `${item.status==='published'?'공개':'임시저장'} · ${item.is_required?'필수 차시':'선택 차시'}${item.is_preview?' · 무료 맛보기':''}` : '제목, 영상과 본문을 입력해 차시를 추가합니다.'}</small></div><span class="lesson-item-action">${item?'편집':'추가'}</span></summary>
    <form class="lesson-editor" data-lesson-form data-course-id="${courseId}" data-id="${item?.id??''}">
      <div class="field-grid">
        <div class="field"><label>차시명</label><input name="title" value="${item?.title??''}" maxlength="150" required/></div>
        <div class="field"><label>정렬 순서</label><input name="sort_order" type="number" min="0" max="1000000" value="${String(item?.sort_order??0)}" required/></div>
      </div>
      <div class="lesson-publish-options">${adminToggle('published',item?.status==='published','차시 공개')}${adminToggle('is_required',item?.is_required!==0,'수료에 필요한 필수 차시')}${adminToggle('is_preview',item?.is_preview===1,'로그인 없이 공개하는 맛보기')}</div>
      <div class="lesson-video-block">
        <fieldset class="lesson-video-settings field"><legend>영상 서비스</legend><div class="lesson-video-options"><label class="lesson-video-option"><input type="radio" name="video_provider" value="none"${selectedProvider==='none'?html` checked`:''}/><span>영상 없음</span></label>${lmsVideoProviders.map(provider=>html`<label class="lesson-video-option"><input type="radio" name="video_provider" value="${provider}"${selectedProvider===provider?html` checked`:''}/><span>${videoProviderLabels[provider]}</span></label>`)}</div>
        </fieldset>
        <div class="field-grid lesson-video-details-grid">
          <div class="field lesson-video-provider-panels">${lmsVideoProviders.map(provider=>{
            const inputName=videoProviderFieldName(provider);
            const inputId=`${editorId}-video-${provider}`;
            const value=selectedProvider===provider?item?.video_url??'':'';
            const help=provider==='cloudflare-stream'
              ? html`<small>Cloudflare Stream의 iframe 주소를 붙여넣으세요. 재생에는 서명 키 설정이 필요합니다. <a href="/admin/lms/video-settings">영상 설정 열기</a></small>`
              : html`<small>${videoProviderLabels[provider]}의 공유 또는 재생 주소를 붙여넣으세요.</small>`;
            return html`<div class="field lesson-video-provider-panel" data-video-provider-panel="${provider}"><label for="${inputId}">${videoProviderLabels[provider]} 영상 주소</label><input id="${inputId}" name="${inputName}" type="url" value="${value}" maxlength="500" placeholder="${provider==='cloudflare-stream'?'https://customer-….cloudflarestream.com/영상ID/iframe':provider==='vimeo'?'https://vimeo.com/…':'https://www.youtube.com/watch?v=…'}"/>${help}</div>`;
          })}</div>
        <div class="field"><label>영상 길이 (초)</label><input name="duration_seconds" type="number" min="0" max="86400" value="${String(item?.duration_seconds??0)}"/></div>
      </div>
      </div>
      <div class="field lesson-body-field"><label for="${editorId}">차시 내용</label>${richDocumentEditor(item?.content??'','content',editorId,'차시 내용',true)}</div>
      <div class="row-actions"><button class="button small" type="submit">${item?'차시 저장':'차시 추가'}</button>${item?html`<a class="button ghost small" href=${`/admin/lms/courses/${courseId}/lessons/${item.id}/assessment`}>퀴즈 편집</a><button class="button ghost small" type="button" data-lesson-delete data-course-id="${courseId}" data-id="${item.id}">${item.archived?'보관됨':'삭제'}</button>`:''}</div>
      <div class="form-message" data-form-message></div>
    </form>
  </details>`;
}

function enrollmentsPage(course:CourseRow,items:Array<{id:string;name:string;email:string;status:string;enrolled_at:number;starts_at:number|null;expires_at:number|null;completed_count:number;lesson_count:number}>,page:number,total:number,pageSize:number){return adminLayout('수강생 관리',html`<div class="admin-breadcrumb"><a href=${`/admin/lms/courses/${course.id}`}>${course.title}</a><span>/</span><span>수강생</span></div><div class="admin-page-heading"><div><h2>수강생 관리</h2><p class="muted">수강권 지급·취소와 필수 차시 진도를 확인합니다.</p></div></div><section class="panel"><form data-enrollment-grant data-course-id=${course.id}><div class="field"><label for="grant-user">회원 ID</label><input id="grant-user" name="userId" maxlength="32" required/><small>회원 상세 화면의 ID를 입력합니다.</small></div><button class="button small" type="submit">수강권 지급</button><div class="form-message" data-form-message></div></form></section><section class="panel admin-list-panel">${items.length?html`<div class="admin-table-wrap"><table class="admin-table"><thead><tr><th>회원</th><th>상태</th><th>진도</th><th>지급일</th><th>처리</th></tr></thead><tbody>${items.map(item=>html`<tr><td data-label="회원"><strong>${item.name}</strong><small>${item.email}</small></td><td data-label="상태">${item.status}</td><td data-label="진도">${item.completed_count} / ${item.lesson_count}</td><td data-label="지급일">${formatDate(item.enrolled_at)}</td><td data-label="처리"><form class="inline-admin-form" data-enrollment-status data-id=${item.id}><select name="status"><option value="active"${item.status==='active'?html` selected`:''}>활성</option><option value="cancelled"${item.status==='cancelled'?html` selected`:''}>취소</option></select><input name="reason" placeholder="변경 사유" required/><button class="button ghost small">저장</button><div class="form-message" data-form-message></div></form>${periodEditor(item)}</td></tr>`)}</tbody></table></div>`:html`<div class="empty admin-empty"><strong>수강생이 없습니다.</strong></div>`}${pagination(`/admin/lms/courses/${course.id}/enrollments`,{page,total,pageSize})}</section>`,'/admin/lms');}

export function registerLmsAdminPages(app:Hono<AppEnv>){registerLmsAssessmentAdminPages(app);registerLmsLearningAdminPages(app);app.get('/admin/lms',async c=>{
  const denied=await requireModulePage(c,'lms');if(denied)return denied;
  if(c.req.query('drawer')==='add')return c.redirect('/admin/lms/courses/new',302);
  const page=Math.max(1,Number.parseInt(c.req.query('page')||'1',10)||1),pageSize=30;
  const search=(c.req.query('q')??'').trim().slice(0,100);
  const requestedAccess=c.req.query('access');
  const access=requestedAccess==='free'||requestedAccess==='paid'?requestedAccess:'';
  const filter="WHERE (?='' OR c.title LIKE ? OR c.slug LIKE ?) AND (?='' OR c.access_type=?)";
  const args=[search,'%'+search+'%','%'+search+'%',access,access];
  const [list,count]=await Promise.all([
    c.env.DB.prepare(`SELECT c.*,p.price AS product_price,p.status AS product_status,
      (SELECT COUNT(*) FROM lessons l WHERE l.course_id=c.id AND l.archived=0) AS lesson_count,
      (SELECT COUNT(*) FROM enrollments e WHERE e.course_id=c.id) AS enrollment_count
      FROM courses c LEFT JOIN products p ON p.id=(SELECT cp.product_id FROM course_products cp WHERE cp.course_id=c.id ORDER BY cp.product_id LIMIT 1)
      ${filter} ORDER BY c.created_at DESC,c.id DESC LIMIT ? OFFSET ?`).bind(...args,pageSize,(page-1)*pageSize).all<CourseRow>(),
    c.env.DB.prepare(`SELECT COUNT(*) AS count FROM courses c ${filter}`).bind(...args).first<{count:number}>(),
  ]);
  return c.html(renderAdminPage(c.get('enabledModuleIds'), () => coursesPage(list.results,page,Number(count?.count??0),pageSize,search,access)));
});
const fromShop = (c: Context<AppEnv>) => c.req.query('from') === 'shop' && c.get('enabledModuleIds').has('shop') && hasPermission(c.get('adminActor').role, 'shop.read');
app.get('/admin/lms/courses/new',async c=>{const denied=await requireModulePage(c,'lms');if(denied)return denied;const products=await c.env.DB.prepare(`SELECT id,name FROM products WHERE status!='archived' ORDER BY name`).all<{id:string;name:string}>();return c.html(renderAdminPage(c.get('enabledModuleIds'), () => courseEditorPage(undefined,[],products.results,'',c.req.query('tab')??'basic',false,c.get('enabledModuleIds')?.has('shop')??false,fromShop(c),c.req.query('access')==='free')));});app.get('/admin/lms/courses/:id/enrollments',async c=>{const denied=await requireModulePage(c,'lms');if(denied)return denied;const course=await c.env.DB.prepare(`SELECT c.*,(SELECT p.price FROM products p JOIN course_products cp ON cp.product_id=p.id WHERE cp.course_id=c.id ORDER BY p.id LIMIT 1) product_price,(SELECT p.status FROM products p JOIN course_products cp ON cp.product_id=p.id WHERE cp.course_id=c.id ORDER BY p.id LIMIT 1) product_status FROM courses c WHERE c.id=?`).bind(c.req.param('id')).first<CourseRow>();if(!course)return c.notFound();const page=Math.max(1,Number.parseInt(c.req.query('page')||'1',10)||1),pageSize=30;const[list,count]=await Promise.all([c.env.DB.prepare(`SELECT e.id,u.name,u.email,e.status,e.enrolled_at,e.starts_at,e.expires_at,COUNT(DISTINCT CASE WHEN l.is_required=1 THEN l.id END) lesson_count,COUNT(DISTINCT CASE WHEN l.is_required=1 AND lp.completed_at IS NOT NULL THEN l.id END) completed_count FROM enrollments e JOIN users u ON u.id=e.user_id LEFT JOIN lessons l ON l.course_id=e.course_id AND l.status='published' AND l.archived=0 LEFT JOIN lesson_progress lp ON lp.enrollment_id=e.id AND lp.lesson_id=l.id WHERE e.course_id=? GROUP BY e.id ORDER BY e.enrolled_at DESC LIMIT ? OFFSET ?`).bind(course.id,pageSize,(page-1)*pageSize).all<{id:string;name:string;email:string;status:string;enrolled_at:number;starts_at:number|null;expires_at:number|null;completed_count:number;lesson_count:number}>(),c.env.DB.prepare('SELECT COUNT(*) count FROM enrollments WHERE course_id=?').bind(course.id).first<{count:number}>()]);return c.html(enrollmentsPage(course,list.results,page,Number(count?.count||0),pageSize));});app.get('/admin/lms/courses/:id',async c=>{const denied=await requireModulePage(c,'lms');if(denied)return denied;const[item,lessonResult,productResult,linked]=await Promise.all([c.env.DB.prepare('SELECT c.*,(SELECT p.price FROM products p JOIN course_products cp ON cp.product_id=p.id WHERE cp.course_id=c.id ORDER BY p.id LIMIT 1) product_price,(SELECT p.status FROM products p JOIN course_products cp ON cp.product_id=p.id WHERE cp.course_id=c.id ORDER BY p.id LIMIT 1) product_status FROM courses c WHERE c.id=?').bind(c.req.param('id')).first<CourseRow>(),c.env.DB.prepare('SELECT * FROM lessons WHERE course_id=? ORDER BY archived,sort_order,created_at').bind(c.req.param('id')).all<LessonRow>(),c.env.DB.prepare(`SELECT id,name FROM products WHERE status!='archived' ORDER BY name`).all<{id:string;name:string}>(),c.env.DB.prepare(`SELECT product_id FROM course_products WHERE course_id=? ORDER BY product_id`).bind(c.req.param('id')).first<{product_id:string}>()]);return item?c.html(renderAdminPage(c.get('enabledModuleIds'), () => courseEditorPage(item,lessonResult.results,productResult.results,linked?.product_id??'',c.req.query('tab')??'basic',c.req.query('created')==='1',c.get('enabledModuleIds')?.has('shop')??false,fromShop(c)))):c.notFound();});}

type CourseInput={slug:string;title:string;description:string;status:string;accessType:string;imageKey:string;productId:string}&NonNullable<ReturnType<typeof courseExtraInput>>;
const courseInputError=(message:string)=>({message});
/** Validate course fields; an empty slug is allowed only when the server generates one on create. */
export function courseInputResult(data:Record<string,unknown>,allowEmptySlug:boolean):{input?:CourseInput;message?:string}{const rawSlug=String(data.slug??'').trim(),slug=rawSlug?slugValue(rawSlug):'',title=requiredText(data.title,2,150),description=optionalTextValue(data.description,10000),status=String(data.status||''),accessType=String(data.access_type||''),imageKey=optionalTextValue(data.image_key,250),productId=optionalTextValue(data.product_id,32);if(!title)return courseInputError('강좌명을 2자 이상 150자 이하로 입력해 주세요.');if(slug===null)return courseInputError('강좌 주소는 영문 소문자, 숫자, 하이픈(-)만 100자 이하로 입력해 주세요. 영상 주소는 차시 구성 탭에서 입력합니다.');if(!slug&&!allowEmptySlug)return courseInputError('강좌 주소를 입력해 주세요.');if(description===null)return courseInputError('강좌 설명은 10,000자 이하로 입력해 주세요.');if(!(status in courseStatusLabels)||!['free','paid'].includes(accessType))return courseInputError('상태와 수강 방식을 다시 선택해 주세요.');if(imageKey===null||productId===null)return courseInputError('대표 이미지 또는 연결 상품을 다시 선택해 주세요.');const extra=courseExtraInput(data);if(!extra)return courseInputError('과목, 수준, 강사, 수강 기간, 가격 표시 값을 확인해 주세요.');return{input:{slug,title,description,status,accessType,imageKey,productId,...extra}};}
export function courseSlugFromTitle(title:string){return title.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,'').slice(0,80).replace(/-+$/,'')||'course';}
export async function uniqueCourseSlug(db:D1Database,base:string){const prefix=base.slice(0,90);const{results}=await db.prepare('SELECT slug FROM courses WHERE substr(slug,1,?)=?').bind(prefix.length,prefix).all<{slug:string}>();const used=new Set(results.map(row=>row.slug));if(!used.has(base))return base;for(let suffix=2;;suffix+=1){const ending='-'+suffix,candidate=base.slice(0,100-ending.length)+ending;if(!used.has(candidate))return candidate;}}
const isCourseSlugConflict=(error:unknown)=>/UNIQUE constraint failed: courses\.slug/i.test(String(error)+String((error as {cause?:unknown})?.cause??''));
const courseSlugConflict={error:'slug_conflict',message:'이미 사용 중인 강좌 주소입니다. 다른 주소를 입력해 주세요.'};
const courseHasEnrollments=(count:number)=>({error:'course_has_enrollments',message:`수강 기록이 있는 강좌(${count}명)는 삭제할 수 없습니다. 수강생의 학습 기록을 보존하려면 강좌 편집에서 상태를 '보관'으로 바꿔 주세요.`});
function lessonInput(data:Record<string,unknown>){const title=requiredText(data.title,2,150),content=optionalTextValue(data.content,30000),sortOrder=integerValue(data.sort_order,0,1_000_000),status=String(data.status||''),required=data.is_required===true||data.is_required==='true';if(!title||content===null||sortOrder===null||!['draft','published'].includes(status))return null;const providerValue=String(data.video_provider??'');let videoUrl='';if(providerValue&&providerValue!=='none'){if(!lmsVideoProviders.includes(providerValue as VideoProvider))return null;const raw=optionalTextValue(data[videoProviderFieldName(providerValue as VideoProvider)],500);if(raw===null||!raw||videoProviderFor(raw)!==providerValue||!videoEmbed(raw,[providerValue as VideoProvider]))return null;videoUrl=raw;}else if(data.video_provider===undefined&&data.video_url!==undefined){const raw=optionalTextValue(data.video_url,500);if(raw===null)return null;if(raw){const provider=videoProviderFor(raw);if(!provider||!lmsVideoProviders.includes(provider)||!videoEmbed(raw,lmsVideoProviders))return null;videoUrl=raw;}}const duration=integerValue(data.duration_seconds??0,0,86400),preview=data.is_preview===true||data.is_preview==='true';if(duration===null)return null;return{title,content,sortOrder,status,required,videoUrl,duration,preview};}

export function registerLmsAdminApi(app:Hono<AppEnv>){
  app.patch('/api/admin/lms/enrollments/:id/period',async c=>{const denied=requireEnabledModule(c,'lms')||requireApiPermission(c,'enrollments.manage');if(denied)return denied;const data=await readJson(c.req);const result=await setEnrollmentPeriod(c.env.DB,c.req.param('id'),data.starts_at,data.expires_at,c.get('adminActor').username,String(data.reason||''));if(result.status===200)await auditFor(c,'enrollment.period','enrollment',c.req.param('id')).run();return c.json(result.body,result.status as 200|400|404);});
  app.post('/api/admin/lms/courses',async c=>{const denied=requireEnabledModule(c,'lms');if(denied)return denied;const data=await readJson(c.req);const{input,message}=courseInputResult(data,true);if(!input)return c.json({error:'invalid_input',message},400);if(input.accessType==='paid'){const saleDenied=requireEnabledModule(c,'shop');if(saleDenied)return saleDenied;}const sale=await courseSalePlan(c.env.DB,input,data);if(sale.error)return c.json({error:'invalid_sale',message:sale.error},400);input.productId=sale.productId!;const generated=!input.slug,base=input.slug||courseSlugFromTitle(input.title);let id='';for(let attempt=0;;attempt+=1){input.slug=generated?await uniqueCourseSlug(c.env.DB,base):base;id=randomHex(16);const now=Date.now();const statements=[...sale.statements!,c.env.DB.prepare('INSERT INTO courses(id,slug,title,description,status,access_type,image_key,created_at,updated_at,subject,level,instructor,duration_days,price_label) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?)').bind(id,input.slug,input.title,input.description,input.status,input.accessType,input.imageKey||null,now,now,input.subject,input.level,input.instructor,input.durationDays,input.priceLabel),auditFor(c,'course.create','course',id,{status:input.status,accessType:input.accessType})];if(input.productId)statements.push(c.env.DB.prepare(`INSERT INTO course_products(course_id,product_id,created_at) VALUES(?,?,?) ON CONFLICT(course_id,product_id) DO NOTHING`).bind(id,input.productId,now));try{await c.env.DB.batch(statements);break;}catch(error){if(!isCourseSlugConflict(error))throw error;if(!generated||attempt===4)return c.json(courseSlugConflict,409);}}await syncMediaUsage(c.env.DB,input.imageKey,'course',id,'image');return c.json({ok:true,id},201);});
  app.patch('/api/admin/lms/courses/:id',async c=>{const denied=requireEnabledModule(c,'lms');if(denied)return denied;const data=await readJson(c.req);const{input,message}=courseInputResult(data,false);if(!input)return c.json({error:'invalid_input',message},400);const found=await c.env.DB.prepare('SELECT id FROM courses WHERE id=?').bind(c.req.param('id')).first();if(!found)return c.json({error:'not_found'},404);if(input.accessType==='paid'){const saleDenied=requireEnabledModule(c,'shop');if(saleDenied)return saleDenied;}const sale=await courseSalePlan(c.env.DB,input,data);if(sale.error)return c.json({error:'invalid_sale',message:sale.error},400);input.productId=sale.productId!;const now=Date.now();const statements=[c.env.DB.prepare('UPDATE courses SET slug=?,title=?,description=?,status=?,access_type=?,image_key=?,updated_at=?,subject=?,level=?,instructor=?,duration_days=?,price_label=? WHERE id=?').bind(input.slug,input.title,input.description,input.status,input.accessType,input.imageKey||null,now,input.subject,input.level,input.instructor,input.durationDays,input.priceLabel,c.req.param('id')),auditFor(c,'course.update','course',c.req.param('id'),{status:input.status,accessType:input.accessType})];statements.push(...sale.statements!);if(input.productId)statements.push(c.env.DB.prepare(`INSERT INTO course_products(course_id,product_id,created_at) VALUES(?,?,?) ON CONFLICT(course_id,product_id) DO NOTHING`).bind(c.req.param('id'),input.productId,now));let results:D1Result[];try{results=await c.env.DB.batch(statements);}catch(error){if(isCourseSlugConflict(error))return c.json(courseSlugConflict,409);throw error;}if(!results[0].meta.changes)return c.json({error:'not_found'},404);await syncMediaUsage(c.env.DB,input.imageKey,'course',c.req.param('id'),'image');return c.json({ok:true});});
  // Enrollments keep learner history, so only courses without them are deleted; lessons, quizzes and product links go with the course.
  app.delete('/api/admin/lms/courses/:id',async c=>{const denied=requireEnabledModule(c,'lms');if(denied)return denied;const id=c.req.param('id');const course=await c.env.DB.prepare('SELECT id,title FROM courses WHERE id=?').bind(id).first<{id:string;title:string}>();if(!course)return c.json({error:'not_found',message:'강좌를 찾을 수 없습니다. 목록을 새로 고쳐 주세요.'},404);const ordered=await c.env.DB.prepare('SELECT 1 FROM order_item_course_snapshots WHERE course_id=? LIMIT 1').bind(id).first();if(ordered)return c.json({error:'course_has_orders',message:'주문 기록이 있는 강좌는 삭제할 수 없습니다. 상태를 보관으로 변경해 주세요.'},409);const enrolled=await c.env.DB.prepare('SELECT COUNT(*) count FROM enrollments WHERE course_id=?').bind(id).first<{count:number}>();if(Number(enrolled?.count||0)>0)return c.json(courseHasEnrollments(Number(enrolled?.count)),409);const unenrolled='NOT EXISTS(SELECT 1 FROM enrollments WHERE course_id=?)';const results=await c.env.DB.batch([c.env.DB.prepare(`DELETE FROM lessons WHERE course_id=? AND ${unenrolled}`).bind(id,id),c.env.DB.prepare(`DELETE FROM courses WHERE id=? AND ${unenrolled}`).bind(id,id),c.env.DB.prepare(`DELETE FROM media_usages WHERE owner_type='course' AND owner_id=? AND NOT EXISTS(SELECT 1 FROM courses WHERE id=?)`).bind(id,id)]);if(!results[1].meta.changes){const count=await c.env.DB.prepare('SELECT COUNT(*) count FROM enrollments WHERE course_id=?').bind(id).first<{count:number}>();return c.json(courseHasEnrollments(Number(count?.count||1)),409);}await auditFor(c,'course.delete','course',id,{title:course.title}).run();return c.json({ok:true});});
  app.post('/api/admin/lms/courses/:courseId/lessons',async c=>{const denied=requireEnabledModule(c,'lms');if(denied)return denied;const input=lessonInput(await readJson(c.req));if(!input)return c.json({error:'invalid_input'},400);const course=await c.env.DB.prepare('SELECT id FROM courses WHERE id=?').bind(c.req.param('courseId')).first();if(!course)return c.json({error:'not_found'},404);const id=randomHex(16),now=Date.now();await c.env.DB.batch([c.env.DB.prepare('INSERT INTO lessons(id,course_id,title,content,sort_order,status,is_required,created_at,updated_at,video_url,duration_seconds,is_preview) VALUES(?,?,?,?,?,?,?,?,?,?,?,?)').bind(id,c.req.param('courseId'),input.title,input.content,input.sortOrder,input.status,input.required?1:0,now,now,input.videoUrl,input.duration,input.preview?1:0),auditFor(c,'lesson.create','lesson',id,{courseId:c.req.param('courseId')})]);return c.json({ok:true,id},201);});
  app.patch('/api/admin/lms/courses/:courseId/lessons/:id',async c=>{const denied=requireEnabledModule(c,'lms');if(denied)return denied;const input=lessonInput(await readJson(c.req));if(!input)return c.json({error:'invalid_input'},400);const result=await c.env.DB.prepare('UPDATE lessons SET title=?,content=?,sort_order=?,status=?,is_required=?,updated_at=?,video_url=?,duration_seconds=?,is_preview=? WHERE id=? AND course_id=?').bind(input.title,input.content,input.sortOrder,input.status,input.required?1:0,Date.now(),input.videoUrl,input.duration,input.preview?1:0,c.req.param('id'),c.req.param('courseId')).run();if(!result.meta.changes)return c.json({error:'not_found'},404);await auditFor(c,'lesson.update','lesson',c.req.param('id')).run();return c.json({ok:true});});
  app.delete('/api/admin/lms/courses/:courseId/lessons/:id',async c=>{const denied=requireEnabledModule(c,'lms');if(denied)return denied;const progress=await c.env.DB.prepare('SELECT 1 found FROM lesson_progress WHERE lesson_id=? LIMIT 1').bind(c.req.param('id')).first();if(progress){await c.env.DB.prepare(`UPDATE lessons SET archived=1,status='draft',updated_at=? WHERE id=? AND course_id=?`).bind(Date.now(),c.req.param('id'),c.req.param('courseId')).run();await auditFor(c,'lesson.archive','lesson',c.req.param('id')).run();return c.json({ok:true,archived:true});}const result=await c.env.DB.prepare('DELETE FROM lessons WHERE id=? AND course_id=?').bind(c.req.param('id'),c.req.param('courseId')).run();if(!result.meta.changes)return c.json({error:'not_found'},404);await auditFor(c,'lesson.delete','lesson',c.req.param('id')).run();return c.json({ok:true});});
  app.post('/api/admin/lms/courses/:courseId/enrollments',async c=>{const denied=requireEnabledModule(c,'lms');if(denied)return denied;const data=await readJson(c.req),userId=String(data.userId||'');if(!/^[a-f0-9]{32}$/.test(userId))return c.json({error:'invalid_user'},400);const [user,course]=await Promise.all([c.env.DB.prepare(`SELECT id FROM users WHERE id=? AND status='active'`).bind(userId).first(),c.env.DB.prepare(`SELECT id FROM courses WHERE id=?`).bind(c.req.param('courseId')).first()]);if(!user||!course)return c.json({error:'not_found'},404);const result=await grantEnrollment(c.env.DB,userId,c.req.param('courseId'),'admin',null,c.get('adminActor').username,null);await auditFor(c,'enrollment.grant','enrollment',result.id,{courseId:c.req.param('courseId'),userId}).run();return c.json({ok:true,id:result.id},result.created?201:200);});
  app.patch('/api/admin/lms/enrollments/:id/status',async c=>{const denied=requireEnabledModule(c,'lms');if(denied)return denied;const data=await readJson(c.req),status=String(data.status||'');if(!['active','cancelled'].includes(status))return c.json({error:'invalid_status'},400);const result=await setEnrollmentStatus(c.env.DB,c.req.param('id'),status as 'active'|'cancelled',c.get('adminActor').username,String(data.reason||''));if(result.status===200)await auditFor(c,'enrollment.status','enrollment',c.req.param('id'),{status}).run();return c.json(result.body,result.status as 200|400|404);});
}

type EnrollmentListRow = { id: string; name: string; email: string; course_id: string; course_title: string; status: string; enrolled_at: number };

function enrollmentCreateDrawer(courses:Array<{id:string;title:string}>, open:boolean){return adminDrawer('enrollment-create','수강 등록',html`<form data-enrollment-grant><p class="drawer-form-note">활성 회원에게 강좌 수강권을 등록합니다.</p><div class="field"><label for="enrollment-drawer-course">강좌</label><select id="enrollment-drawer-course" name="courseId" required><option value="">강좌 선택</option>${courses.map(course=>html`<option value=${course.id}>${course.title}</option>`)}</select></div><div class="field"><label for="enrollment-drawer-user">회원 ID</label><input id="enrollment-drawer-user" name="userId" maxlength="32" required/><small>회원 상세 화면의 ID를 입력합니다.</small></div><div class="form-actions"><button class="button" type="submit">수강 등록</button><button class="button ghost" type="button" data-admin-drawer-close>취소</button><div class="form-message" data-form-message></div></div></form>`,open,'교육');}

function allEnrollmentsPage(items: EnrollmentListRow[], page: number, total: number, pageSize: number, courses:Array<{id:string;title:string}>=[], drawerOpen=false) {
  return adminLayout('수강 목록', html`${adminListHeading('수강 목록', '전체 강좌의 수강 상태와 등록일을 관리합니다.', total, html`<a class="button" href="/admin/lms/access">수강 권한 부여</a>`)}<section class="panel admin-list-panel">${items.length ? html`<div class="admin-table-wrap"><table class="admin-table"><thead><tr><th>회원</th><th>강좌</th><th>상태</th><th>등록일</th><th>동작</th></tr></thead><tbody>${items.map((item) => html`<tr><td data-label="회원"><strong>${item.name}</strong><small>${item.email}</small></td><td data-label="강좌"><a class="table-action" href=${`/admin/lms/courses/${item.course_id}/enrollments`}>${item.course_title}</a></td><td data-label="상태">${item.status === 'active' ? '활성' : '취소'}</td><td data-label="등록일">${formatDate(item.enrolled_at)}</td><td data-label="동작"><a class="table-action" href=${`/admin/lms/courses/${item.course_id}/enrollments`}>수강 관리</a></td></tr>`)}</tbody></table></div>` : html`<div class="empty admin-empty"><strong>등록된 수강이 없습니다.</strong><p>수강 등록에서 회원과 강좌를 선택해 등록할 수 있습니다.</p><a class="button small" href="/admin/lms/access">첫 수강 권한 부여</a></div>`}${pagination('/admin/lms/enrollments', { page, total, pageSize })}</section>${enrollmentCreateDrawer(courses,drawerOpen)}`,'/admin/lms/enrollments');
}

function enrollmentCreatePage(courses: Array<{ id: string; title: string }>) {
  return adminLayout('수강 등록', html`<div class="admin-breadcrumb"><a href="/admin/lms/enrollments">수강 목록</a><span>/</span><span>수강 등록</span></div><div class="admin-page-heading"><div><h2>수강 등록</h2><p class="muted">활성 회원에게 강좌 수강권을 등록합니다.</p></div><a class="button ghost small" href="/admin/lms/enrollments">목록으로</a></div><section class="panel editor-panel"><form data-enrollment-grant><div class="field-grid"><div class="field"><label for="enrollment-course">강좌</label><select id="enrollment-course" name="courseId" required><option value="">강좌 선택</option>${courses.map((course) => html`<option value=${course.id}>${course.title}</option>`)}</select></div><div class="field"><label for="enrollment-user">회원 ID</label><input id="enrollment-user" name="userId" maxlength="32" required /><small>회원 상세 화면의 ID를 입력합니다.</small></div></div><div class="form-actions"><button class="button" type="submit">수강 등록</button><div class="form-message" data-form-message></div></div></form></section>`,'/admin/lms/enrollments');
}

export function registerLmsAdminCmsPages(app: Hono<AppEnv>) {
  app.use('/admin/lms/video-settings',bodyLimit({maxSize:16384}));
  app.get('/admin/lms/video-settings',async c=>{
    const denied=await requireModulePage(c,'lms');if(denied)return denied;
    const manageDenied=await requirePagePermission(c,'lms.manage');if(manageDenied)return manageDenied;
    if(!lmsVideoProviders.includes('cloudflare-stream'))return c.notFound();
    const settings=await readCloudflareStreamSigningKey(c.env.DB,c.env.DATA_ENCRYPTION_KEY);
    const status=c.req.query('saved')?'saved':c.req.query('cleared')?'cleared':c.req.query('error')==='invalid'?'invalid':'';
    return c.html(cloudflareStreamSettingsPage(settings,status));
  });
  app.post('/admin/lms/video-settings',async c=>{
    const denied=requireEnabledModule(c,'lms');if(denied)return denied;
    if(!isSameOrigin(c))return c.text('요청 출처를 확인할 수 없습니다.',403);
    if(!lmsVideoProviders.includes('cloudflare-stream'))return c.notFound();
    const data=await c.req.parseBody();
    if(data.action==='clear'){
      await c.env.DB.prepare('DELETE FROM site_settings WHERE setting_key=?').bind(CLOUDFLARE_STREAM_SETTING_KEY).run();
      await auditFor(c,'lms.video-signing-key.clear','settings','cloudflare-stream').run();
      return c.redirect('/admin/lms/video-settings?cleared=1',303);
    }
    const existing=await readCloudflareStreamSigningKey(c.env.DB,c.env.DATA_ENCRYPTION_KEY);
    const submittedKeyId=typeof data.keyId==='string'?data.keyId.trim():'';
    const keyId=submittedKeyId||existing?.keyId||'';
    const submittedJwk=typeof data.jwk==='string'?data.jwk.trim():'';
    const jwk=submittedJwk||existing?.jwk||'';
    if(!keyId||!jwk||jwk.length>12000||(existing&&keyId!==existing.keyId&&!submittedJwk)||!await validateCloudflareStreamSigningKey(keyId,jwk)){
      return c.redirect('/admin/lms/video-settings?error=invalid',303);
    }
    const encrypted=await encryptJson({keyId,jwk},c.env.DATA_ENCRYPTION_KEY);
    await c.env.DB.prepare('INSERT INTO site_settings(setting_key,setting_value,updated_at) VALUES(?,?,?) ON CONFLICT(setting_key) DO UPDATE SET setting_value=excluded.setting_value,updated_at=excluded.updated_at').bind(CLOUDFLARE_STREAM_SETTING_KEY,encrypted,Date.now()).run();
    await auditFor(c,'lms.video-signing-key.update','settings','cloudflare-stream').run();
    return c.redirect('/admin/lms/video-settings?saved=1',303);
  });
  app.get('/admin/lms/enrollments', async (c) => {
    const denied = await requireModulePage(c, 'lms');
    if (denied) return denied;
    const page = Math.max(1, Number.parseInt(c.req.query('page') || '1', 10) || 1);
    const pageSize = 30;
    const [list, count, courses] = await Promise.all([
      c.env.DB.prepare(`SELECT e.id,u.name,u.email,e.course_id,c.title course_title,e.status,e.enrolled_at FROM enrollments e JOIN users u ON u.id=e.user_id JOIN courses c ON c.id=e.course_id ORDER BY e.enrolled_at DESC LIMIT ? OFFSET ?`).bind(pageSize, (page - 1) * pageSize).all<EnrollmentListRow>(),
      c.env.DB.prepare('SELECT COUNT(*) count FROM enrollments').first<{ count: number }>(),
      c.env.DB.prepare("SELECT id,title FROM courses WHERE status!='archived' ORDER BY title").all<{ id: string; title: string }>(),
    ]);
    return c.html(allEnrollmentsPage(list.results, page, Number(count?.count || 0), pageSize, courses.results, c.req.query('drawer') === 'add'));
  });
  app.get('/admin/lms/enrollments/new', async (c) => {
    const denied = await requireModulePage(c, 'lms');
    if (denied) return denied;
    return c.redirect('/admin/lms/enrollments?drawer=add', 301);
  });
}


function courseExtraFields(item?:CourseRow) {
  return html`<div class="field full">
    <label for="course-duration">수강기간 (일)</label>
    <input id="course-duration" name="duration_days" type="number" min="1" max="3650" value="${String(item?.duration_days??'')}"/>
    <small>비워 두면 기간 제한이 없습니다. 기간을 바꾸면 새로 등록하는 수강생부터 적용됩니다.</small>
  </div>
  <details class="field full course-create-optional"><summary>분류·강사·등록 안내 (선택)</summary>
    <div class="field-grid">
      <div class="field"><label for="course-subject">과목·분류</label><input id="course-subject" name="subject" value="${item?.subject??''}" maxlength="100"/></div>
      <div class="field"><label for="course-level">수준</label><input id="course-level" name="level" value="${item?.level??''}" maxlength="100"/></div>
      <div class="field"><label for="course-instructor">강사</label><input id="course-instructor" name="instructor" value="${item?.instructor??''}" maxlength="200"/></div>
      <div class="field"><label for="course-price-note">가격·등록 안내</label><input id="course-price-note" name="price_label" maxlength="150" value="${item?.price_label??''}"/></div>
    </div>
  </details>`;
}
function courseExtraInput(data:Record<string,unknown>){const subject=optionalTextValue(data.subject,100),level=optionalTextValue(data.level,100),instructor=optionalTextValue(data.instructor,200),priceLabel=optionalTextValue(data.price_label,150),durationDays=data.duration_days===undefined||data.duration_days===null||data.duration_days===''?null:integerValue(data.duration_days,1,3650);if(subject===null||level===null||instructor===null||priceLabel===null||(durationDays===null&&data.duration_days!==undefined&&data.duration_days!==null&&data.duration_days!==''))return null;return{subject,level,instructor,priceLabel,durationDays};}
function periodEditor(item:{id:string;starts_at:number|null;expires_at:number|null}){return html`<details><summary>기간 설정·연장</summary><form data-enrollment-period data-id="${item.id}"><label>시작<input name="starts_at" type="datetime-local" data-time-value="${item.starts_at?new Date(item.starts_at).toISOString():''}"/></label><label>종료<input name="expires_at" type="datetime-local" data-time-value="${item.expires_at?new Date(item.expires_at).toISOString():''}"/></label><small>브라우저 현지 시간 기준. 종료를 비우면 기간 제한 없음.</small><input name="reason" required minlength="2" maxlength="500" placeholder="변경 사유"/><button class="button ghost small">기간 저장</button><div data-form-message></div></form></details>`;}
