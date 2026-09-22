import { html } from 'hono/html';

// 모듈 화면이 요구하는 최소 UI 계약이다. 새 사이트의 디자인 시스템으로 교체한다.
export function layout(title: string, body: ReturnType<typeof html>) {
  return html`<!doctype html><html lang="ko"><head><meta charset="utf-8"/><meta name="viewport" content="width=device-width,initial-scale=1"/><title>${title}</title></head><body><main>${body}</main></body></html>`;
}

export function adminLayout(title: string, body: ReturnType<typeof html>, _active: string) {
  return html`<!doctype html><html lang="ko"><head><meta charset="utf-8"/><meta name="viewport" content="width=device-width,initial-scale=1"/><title>${title} | 관리자</title></head><body><aside><!-- enabledAdminModules()로 메뉴 구성 --></aside><main>${body}</main></body></html>`;
}

export function formatDate(value: number) {
  return new Intl.DateTimeFormat('ko-KR', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Seoul' }).format(new Date(value));
}

export function pagination(path: string, options: { page:number; total:number; pageSize:number; [key:string]:string|number }) {
  const pages=Math.max(1,Math.ceil(options.total/options.pageSize));
  return html`<nav aria-label="페이지"><span>${options.page} / ${pages}</span>${options.page>1?html`<a href=${`${path}?page=${options.page-1}`}>이전</a>`:''}${options.page<pages?html`<a href=${`${path}?page=${options.page+1}`}>다음</a>`:''}</nav>`;
}
