import type { Context, Hono } from 'hono';
import { html, raw } from 'hono/html';
import type { createCmsClient } from '../src/cms/client.ts';
import type { CmsForm, CmsPostSummary } from '../src/cms/contracts.ts';
import type { AppEnv } from '../src/types.ts';
import { demoImageUrl } from './demo-images.ts';
import type { HomeExtras } from './home.ts';
import { accountPath, cover, coursePath, demoPath, emptyState, pager, type Html, type Section } from './views.ts';

type Page = Context<AppEnv>;
type Pages = {
  client: (c: Page) => ReturnType<typeof createCmsClient>;
  requestCms: (c: Page, url: string, init?: RequestInit) => Promise<Response>;
  respond: (c: Page, title: string, section: Section, signedIn: boolean, body: Html, status?: 200 | 400 | 403 | 404 | 409 | 503) => Promise<Response>;
};
type Order = { id: string; order_number: string; total_amount: number; workflow_status: string; created_at: number; products?: string };
type CartItem = { id: string; slug: string; name: string; image_key: string | null; price: number; quantity: number };
type OrderDetail = Order & { items: { product_name: string; unit_price: number; quantity: number }[] };
type IncludedCourse = { slug: string; title: string; instructor: string; duration_days: number | null; lesson_count: number };

const pass = 'ui-starter-pass';
const demoForms = new Set(['learning-inquiry', 'team-training']);
const boardTitles = { notice: '공지사항', questions: '수강생 질문', resources: '학습 자료', reviews: '수강 후기' };
type Board = keyof typeof boardTitles;
const won = (value: number) => `${value.toLocaleString('ko-KR')}원`;
const date = new Intl.DateTimeFormat('ko-KR', { dateStyle: 'medium', timeZone: 'Asia/Seoul' });
const postPath = (board: Board, slug?: string) =>
  (board === 'notice' ? '/notices' : `/lounge/${board}`) + (slug ? '/' + encodeURIComponent(slug) : '');
const isBoard = (id: string): id is Board => Object.hasOwn(boardTitles, id);
const isEnabled = (c: Page) => c.env?.JORIPLMS_SAMPLE_PREVIEW === '1';
const orderLabel = (state: string) => ({ paid: '결제 완료', completed: '결제 완료', pending_payment: '결제 대기', cancelled: '취소', refunded: '환불' }[state] ?? '처리 중');
// Shows the list price and discount rate when a product is on sale below its list price.
function salePrice(item: { price: number; compareAtPrice: number | null }, className: string) {
  const list = item.compareAtPrice;
  const percent = list === null || item.price <= 0 ? 0 : Math.round((1 - item.price / list) * 100);
  if (list === null || percent < 1) return html`<strong class="${className}">${won(item.price)}</strong>`;
  return html`<span class="shop-sale"><s><span class="sr-only">정가 </span>${won(list)}</s><span><em><span class="sr-only">할인율 </span>${percent}%</em><strong class="${className}">${won(item.price)}</strong></span></span>`;
}
const link = (href: string, label: string) => html`<a class="text-link" href=${href}>${label} <span aria-hidden="true">›</span></a>`;
const actions = (...items: Html[]) => html`<div class="page-actions">${items}</div>`;
const sectionTitle = (title: string, href: string, label: string) =>
  html`<div class="section-heading"><h2>${title}</h2>${link(href, label)}</div>`;
const button = (href: string, label: string, secondary = false) =>
  html`<a class="${secondary ? 'button outline' : 'button'}" href="${href}">${label}</a>`;

function postList(board: Board, items: CmsPostSummary[]) {
  return html`<ul class="post-list">${items.map(item => html`<li><a href=${postPath(board, item.slug)}>
    <span><strong>${item.title}</strong>${board !== 'notice' && item.excerpt ? html`<small>${item.excerpt}</small>` : ''}</span>
    ${board === 'notice' && item.publishedAt ? html`<time datetime=${new Date(item.publishedAt).toISOString()}>${date.format(item.publishedAt)}</time>` : ''}
  </a></li>`)}</ul>`;
}

function supportLinks() {
  return html`<nav class="home-links" aria-label="도움말과 문의">
    ${link('/help', '자주 묻는 질문')}${link('/contact', '수강 문의')}${link('/guide', '이용 안내')}
  </nav>`;
}

const promotions: HomeExtras['promotions'] = [
  { courseSlug: 'design-system-basics', tone: 'blue', image: demoImageUrl('site/demo/promo-design-system-73ae0db143.webp')!,
    mobileImage: demoImageUrl('site/demo/promo-design-system-m-1f194cd65f.webp')!,
    headline: '흔들리지 않는 UI, 규칙부터 세우세요', description: '팀이 함께 쓰는 디자인 시스템, 10개 차시로 끝내기. 무료로 시작하기',
    href: demoPath('/courses/design-system-basics/continue') },
  { courseSlug: 'ai-prompt-for-work', tone: 'oat', image: demoImageUrl('site/demo/promo-ai-prompts-3fcb2c25cb.webp')!,
    mobileImage: demoImageUrl('site/demo/promo-ai-prompts-m-ebc8802fac.webp')!,
    headline: '칼퇴를 부르는 AI 프롬프트 공식', description: '회의록·메일·요약까지, 매일 30분을 돌려받는 법. 강의 자세히 보기' },
  { courseSlug: 'spreadsheet-dashboard', tone: 'teal', image: demoImageUrl('site/demo/promo-spreadsheet-d4cc7a679f.webp')!,
    mobileImage: demoImageUrl('site/demo/promo-spreadsheet-m-99f2146cc5.webp')!,
    headline: '주간 보고, 숫자만 바꾸면 끝', description: '한 번 만들어 계속 쓰는 스프레드시트 대시보드. 35% 할인. 강의 자세히 보기' },
];

// The preview home adds the demo storefront, notices and lounge around the shared course home.
export async function demoHomeExtras(c: Page, cms: ReturnType<typeof createCmsClient>): Promise<HomeExtras> {
  const posts = (board: Board, pageSize: number) => cms.posts(board, { pageSize }).then(result => result.data).catch(() => []);
  const [products, notices, resources] = await Promise.all([
    cms.products().then(result => result.data).catch(() => []), posts('notice', 5), posts('resources', 3),
  ]);
  const bundle = products.find(item => item.slug === pass);
  const notice = notices[0];
  return {
    bannerMessages: [
      { label: '이벤트', title: '연말 수강권 할인', description: 'UI 실무 스타터 수강권 43% 할인 (~12. 31.)',
        href: '/shop', action: '수강권 보기', tone: 'blue', image: demoImageUrl('site/demo/promo-year-end-art-ad44c8ff68.webp')! },
      ...(notice ? [{ label: '공지', title: notice.title, href: postPath('notice', notice.slug), action: '공지 보기',
        tone: 'teal' as const, image: demoImageUrl('site/demo/promo-notice-art-7f941d77d5.webp')! }] : []),
    ],
    promotions,
    links: [
      { href: '/shop', label: '수강권', icon: 'ticket' },
      { href: '/notices', label: '학습 라운지', icon: 'chat' },
      { href: '/guide', label: '이용 안내', icon: 'guide' },
    ],
    afterRanked: bundle ? html`<section class="home-pass"><div><span class="hero-label">수강권</span><h2>${bundle.name}</h2><p>${bundle.description}</p>
      ${salePrice(bundle, 'pass-price')}</div>${button('/shop/' + bundle.slug, '수강권 자세히')}</section>` : undefined,
    footer: html`<div class="home-columns"><section>${sectionTitle('공지사항', '/notices', '공지 전체')}${postList('notice', notices)}</section>
        <section>${sectionTitle('학습 자료', '/lounge/resources', '라운지 둘러보기')}${postList('resources', resources)}</section></div>
      ${supportLinks()}`,
  };
}

export function registerDemoPages(app: Hono<AppEnv>, { client, requestCms, respond }: Pages) {
  const get = (path: string, handler: (c: Page) => Promise<Response>) =>
    app.get(path, (c, next) => isEnabled(c) ? handler(c) : next());
  const render = async (c: Page, title: string, section: Section, body: Html, status: 200 | 400 | 404 | 503 = 200) =>
    respond(c, title, section, Boolean(await c.get('userSession')), body, status);
  const missing = (c: Page, section: Section, message = '요청한 내용을 찾을 수 없습니다.') =>
    render(c, '페이지를 찾을 수 없습니다', section, emptyState(message, '목록에서 다시 확인해 주세요.', button('/', '홈으로')), 404);
  const unavailable = (c: Page, section: Section) =>
    render(c, '잠시 후 다시 시도해 주세요', section, emptyState('내용을 불러오지 못했습니다', '잠시 후 새로고침해 주세요.'), 503);
  const commerce = async <T>(c: Page, path: string): Promise<T | null> => {
    const response = await requestCms(c, new URL('/api/cms/v1/demo' + path, c.req.url).href);
    return response.ok ? (await response.json() as { data: T }).data : null;
  };

  get('/shop', async c => {
    try {
      const { data } = await client(c).products();
      return render(c, '수강권', 'shop', html`<div class="page-intro"><h1>수강권</h1><p>필요한 강의를 한 과목씩 듣거나, 실무 주제에 맞춰 묶어서 시작하세요.</p></div>
        ${data.length ? html`<div class="cards shop-cards">${data.map(item => html`<article class="card"><a class="card-link" href=${'/shop/' + item.slug}>
          <div class="cover-frame">${cover({ image_key: item.imageKey, slug: item.slug })}</div>
          <div class="card-body"><h2>${item.name}</h2><p>${item.description}</p>${salePrice(item, 'price')}</div></a></article>`)}</div>`
          : emptyState('판매 중인 수강권이 없습니다', '무료 강의부터 둘러보세요.', button('/courses', '강의 탐색'))}`);
    } catch {
      return unavailable(c, 'shop');
    }
  });

  get('/shop/:slug', async c => {
    const slug = c.req.param('slug') ?? '';
    try {
      const [{ data: item }, included] = await Promise.all([
        client(c).product(slug), commerce<IncludedCourse[]>(c, '/offers/' + encodeURIComponent(slug)),
      ]);
      const courses = included ?? [];
      const actor = await c.get('userSession');
      return render(c, item.name, 'shop', html`<a class="back" href="/shop">‹ 수강권</a>
        <div class="detail-grid store-detail"><section>
          <div class="store-cover">${cover({ image_key: item.imageKey, slug: item.slug }, true)}</div>
          <h2>포함 강의</h2><ul class="post-list">${courses.map(course => html`<li><a href=${coursePath(course.slug)}>
            <span><strong>${course.title}</strong><small>${course.lesson_count}차시 · ${course.instructor}${course.duration_days ? ` · 수강 기간 ${course.duration_days}일` : ''}</small></span><span>강의 상세 ›</span>
          </a></li>`)}</ul>
        </section><aside class="checkout-panel">
          <h1>${item.name}</h1><p>${item.description}</p>${salePrice(item, 'store-price')}
          ${!courses.length ? html`<p class="notice">현재 이 수강권을 구매할 수 없습니다.</p>` : actor ? html`<form method="post" action="/cart/items"><input type="hidden" name="productId" value=${item.id}>
            <input type="hidden" name="quantity" value="1"><button class="button">장바구니에 담기</button></form>`
          : button(demoPath('/shop/' + item.slug), '구매 시작')}
          <p class="notice">결제 후 내 강의에서 바로 학습할 수 있습니다. 실제로 청구되지 않습니다.</p>
          ${link('/cart', '장바구니 보기')}
        </aside></div>`);
    } catch (error) {
      return String(error).includes('cms_request_failed:404') ? missing(c, 'shop', '수강권을 찾을 수 없습니다.') : unavailable(c, 'shop');
    }
  });

  get('/cart', async c => {
    if (!c.get('samplePreview')) return await c.get('userSession') ? missing(c, 'shop') : c.redirect(demoPath('/cart'));
    const items = await commerce<CartItem[]>(c, '/cart');
    if (!items) return unavailable(c, 'shop');
    const error = c.req.query('error');
    return render(c, '장바구니', 'shop', html`<div class="page-intro"><h1>장바구니</h1><p>구매할 강의와 수강권을 확인하세요.</p></div>
      ${error ? html`<p class="notice" role="alert">${error === 'limit' ? '요청이 많습니다. 잠시 후 다시 시도해 주세요.' : '주문을 완료하지 못했습니다. 상품을 확인하고 다시 시도해 주세요.'}</p>` : ''}
      ${items.length ? html`<div class="detail-grid"><ul class="cart-items">${items.map(item => html`<li>
        <div class="cart-thumb">${cover(item)}</div><div><a class="text-link" href=${'/shop/' + item.slug}>${item.name}</a><strong>${won(item.price * item.quantity)}</strong></div>
        <form method="post" action="/cart/items/remove"><input type="hidden" name="productId" value=${item.id}><button class="plain-button">삭제</button></form>
      </li>`)}</ul><aside class="checkout-panel"><h2>결제 금액</h2><strong class="store-price">${won(items.reduce((sum, item) => sum + item.price * item.quantity, 0))}</strong>
        <p class="notice">카드나 계좌 정보 입력 없이 진행하며 실제로 청구되지 않습니다.</p>
        <form method="post" action="/shop/checkout"><button class="button">결제 진행</button></form></aside></div>`
      : emptyState('장바구니가 비어 있습니다', '관심 있는 강의와 수강권을 담아보세요.', button('/shop', '수강권 보기'))}`);
  });

  get('/account/orders', async c => {
    if (!c.get('samplePreview')) return await c.get('userSession') ? missing(c, 'account') : c.redirect(demoPath('/account/orders'));
    const orders = await commerce<Order[]>(c, '/orders');
    if (!orders) return unavailable(c, 'account');
    return render(c, '주문 내역', 'account', html`<a class="back" href=${accountPath}>‹ 내 강의</a><h1>주문 내역</h1>
      ${orders.length ? html`<ul class="post-list">${orders.map(order => html`<li><a href=${'/account/orders/' + order.id}>
        <span><strong>${order.products ?? order.order_number}</strong><small>${date.format(order.created_at)} · ${order.order_number}</small></span>
        <span>${orderLabel(order.workflow_status)} · ${won(order.total_amount)}</span></a></li>`)}</ul>`
        : emptyState('주문 내역이 없습니다', '수강권을 주문하면 여기에 표시됩니다.', button('/shop', '수강권 보기'))}`);
  });

  get('/account/orders/:id', async c => {
    const id = c.req.param('id') ?? '';
    const order = /^[a-f0-9]{32}$/.test(id) ? await commerce<OrderDetail>(c, '/orders/' + id) : null;
    if (!order) return missing(c, 'account', '주문을 찾을 수 없습니다.');
    return render(c, '주문 상세', 'account', html`<a class="back" href="/account/orders">‹ 주문 내역</a>
      <div class="page-intro"><h1>${orderLabel(order.workflow_status)}</h1><p>주문번호 ${order.order_number}</p></div>
      <div class="checkout-panel order-summary"><h2>주문 상품</h2>
        <ul class="post-list">${order.items.map(item => html`<li class="order-line"><strong>${item.product_name}</strong><span>${won(item.unit_price * item.quantity)}</span></li>`)}</ul>
        <p class="notice">실제 청구 금액은 0원입니다.</p>
        ${actions(button(accountPath, '내 강의에서 수강'), button('/account/orders', '주문 내역 보기', true))}</div>`);
  });

  const listBoard = async (c: Page, board: Board) => {
    const q = (c.req.query('q') ?? '').trim().slice(0, 100);
    const page = Math.min(10000, Math.max(1, Number.parseInt(c.req.query('page') ?? '', 10) || 1));
    try {
      const { data, meta } = await client(c).posts(board, { q, page, pageSize: 12 });
      return render(c, boardTitles[board], 'lounge', html`<div class="page-intro"><h1>학습 라운지</h1>
        <p>강의 소식, 수강생 질문과 학습 자료를 확인하세요.</p></div>
        <nav class="lounge-tabs" aria-label="게시판">${(Object.keys(boardTitles) as Board[]).map(key => html`
          <a href=${postPath(key)} aria-current=${key === board ? 'page' : 'false'}>${boardTitles[key]}</a>`)}</nav>
        <div class="detail-grid"><section aria-label="${boardTitles[board]}">
          <form class="board-search" action=${postPath(board)} method="get"><label class="sr-only" for="post-search">게시글 검색</label>
            <input id="post-search" type="search" name="q" value="${q}" placeholder="게시글 검색"><button class="button outline">검색</button></form>
          ${data.length ? postList(board, data) : emptyState(q ? '검색 결과가 없습니다' : '게시글이 없습니다', '다른 게시판을 둘러보거나 검색어를 바꿔보세요.')}
          ${pager(page, meta.totalPages, n => postPath(board) + '?' + new URLSearchParams({ q, page: String(n) }))}
        </section><aside class="checkout-panel"><h2>학습에 도움이 필요하세요?</h2>
          <div class="stacked-links">${link('/help', '자주 묻는 질문')}${link('/contact', '수강 문의')}${link('/guide', '이용 안내')}</div>
        </aside></div>`);
    } catch {
      return unavailable(c, 'lounge');
    }
  };
  const detailPost = async (c: Page, board: Board, slug: string) => {
    try {
      const { data } = await client(c).post(board, slug);
      return render(c, data.title, 'lounge', html`<a class="back" href=${postPath(board)}>‹ ${boardTitles[board]}</a>
        <article class="readable-post"><h1>${data.title}</h1>
          ${data.publishedAt && board === 'notice' ? html`<p class="meta">${date.format(data.publishedAt)}</p>` : ''}
          <div class="prose">${raw(data.bodyHtml)}</div>
          ${data.attachments?.length ? html`<ul>${data.attachments.map(file => html`<li><a href=${file.url}>${file.name}</a></li>`)}</ul>` : ''}
        </article>`);
    } catch (error) {
      return String(error).includes('cms_request_failed:404') ? missing(c, 'lounge', '게시글을 찾을 수 없습니다.') : unavailable(c, 'lounge');
    }
  };
  get('/lounge', async c => c.redirect('/notices'));
  get('/notices', c => listBoard(c, 'notice'));
  get('/notices/:slug', c => detailPost(c, 'notice', c.req.param('slug') ?? ''));
  get('/lounge/:board', c => {
    const board = c.req.param('board') ?? '';
    return isBoard(board) ? listBoard(c, board) : missing(c, 'lounge');
  });
  get('/lounge/:board/:slug', c => {
    const board = c.req.param('board') ?? '';
    return isBoard(board) ? detailPost(c, board, c.req.param('slug') ?? '') : missing(c, 'lounge');
  });

  get('/guide', c => render(c, '이용 안내', 'guide', html`<div class="page-intro"><h1>이용 안내</h1>
    <p>강의를 선택하는 순간부터 학습과 운영 화면까지 둘러보세요.</p></div>
    <div class="guide-panels"><section><h2>수강하기</h2><p>무료 강의는 바로 시작하고, 유료 강의는 수강권으로 이용하세요.</p>
      <ol><li>강의 상세에서 첫 차시를 확인합니다.</li><li>영상을 보고 차시를 완료합니다.</li><li>내 강의에서 이어서 수강합니다.</li></ol>
      ${button(demoPath('/courses/design-system-basics/continue'), '무료 강의 시작')}</section>
      <section><h2>관리자 화면</h2><p>강의와 차시가 등록된 모습을 확인할 수 있습니다.</p>
      <p>체험 화면은 읽기 전용입니다.</p>${button('/admin/demo', '관리자 체험', true)}</section></div>${supportLinks()}`));

  get('/help', async c => {
    try {
      const cms = client(c);
      const { data } = await cms.posts('faq', { pageSize: 8 });
      const answers = await Promise.all(data.map(item => cms.post('faq', item.slug).then(result => result.data).catch(() => null)));
      return render(c, '학습 도움말', 'help', html`<div class="page-intro"><h1>학습 도움말</h1><p>수강과 주문에 관한 질문을 확인하세요.</p></div>
        <div class="detail-grid"><section class="faq-list"><h2>자주 묻는 질문</h2>
          ${answers.flatMap(item => item ? html`<details><summary>${item.title}</summary><div class="prose">${raw(item.bodyHtml)}</div></details>` : [])}
        </section><aside class="checkout-panel"><h2>도움이 더 필요하세요?</h2>${button('/contact', '수강 문의', true)}</aside></div>`);
    } catch {
      return unavailable(c, 'help');
    }
  });

  get('/contact', async c => {
    try {
      const { data } = await client(c).forms('consultation');
      return render(c, '문의 및 신청', 'help', html`<div class="page-intro"><h1>문의 및 신청</h1>
        <p>수강에 대해 문의하거나 단체 교육에 관심을 남겨보세요.</p></div><div class="guide-panels">
        ${data.filter(item => demoForms.has(item.slug)).map(item => html`<section><h2>${item.title}</h2><p>${item.description}</p>
          ${button('/contact/' + item.slug, item.title + '하기', true)}</section>`)}</div>`);
    } catch {
      return unavailable(c, 'help');
    }
  });

  const contactForm = (c: Page, form: CmsForm, status: 200 | 400 = 200) =>
    render(c, form.title, 'help', html`<a class="back" href="/contact">‹ 문의 및 신청</a><div class="page-intro"><h1>${form.title}</h1><p>${form.description}</p></div>
      ${form.state !== 'open' ? emptyState('현재 접수할 수 없습니다', '문의 및 신청 목록을 확인해 주세요.')
      : html`<form class="checkout-panel contact-form" method="post" action=${'/contact/' + form.slug}>
        ${status === 400 ? html`<p class="notice" role="alert">선택 항목과 확인란을 점검해 주세요.</p>` : ''}
        <input type="hidden" name="version" value=${form.version}><input type="hidden" name="key" value=${crypto.randomUUID()}>
        ${form.fields.filter(field => field.type === 'select').map(field => html`<label>${field.label}
          <select name="${field.key}"${field.required ? html` required` : ''}><option value="">선택하세요</option>
            ${field.options.map(option => html`<option value="${option}">${option}</option>`)}</select></label>`)}
        <label class="consent"><input type="checkbox" name="consent" value="yes" required>${form.consentText}</label>
        <button class="button">접수하기</button></form>`}`, status);

  get('/contact/:slug', async c => {
    const slug = c.req.param('slug') ?? '';
    if (!demoForms.has(slug)) return missing(c, 'help');
    try {
      const { data } = await client(c).form(slug);
      return contactForm(c, data);
    } catch {
      return unavailable(c, 'help');
    }
  });
  app.post('/contact/:slug', async (c, next) => {
    if (!isEnabled(c)) return next();
    if (c.req.header('Origin') !== new URL(c.req.url).origin) return c.text('요청 출처를 확인해 주세요.', 403);
    const slug = c.req.param('slug');
    if (!demoForms.has(slug)) return missing(c, 'help');
    try {
      const { data: form } = await client(c).form(slug);
      const body = await c.req.parseBody();
      const values = Object.fromEntries(form.fields.filter(field => field.type === 'select').map(field => [field.key, String(body[field.key] ?? '')]));
      const result = await requestCms(c, new URL(`/api/cms/v1/forms/${slug}/submissions`, c.req.url).href, {
        method: 'POST', headers: { 'Content-Type': 'application/json', 'Idempotency-Key': String(body.key ?? '') },
        body: JSON.stringify({ version: Number(body.version), consent: body.consent === 'yes', values }),
      });
      return result.ok ? render(c, '접수 완료', 'help', html`<div class="page-intro"><h1>접수 완료</h1><p role="status">${form.title} 항목을 등록했습니다.</p></div>${button('/help', '학습 도움말로 돌아가기')}`)
        : contactForm(c, form, 400);
    } catch {
      return unavailable(c, 'help');
    }
  });
}
