import type { Context, Hono } from 'hono';
import { engagementApi, type CourseStats, type LatestReview, type ReviewPage, type WishlistCourse } from '../cms/extensions/course-engagement.ts';
import type { AppEnv } from '../src/types.ts';
import { coursePath, demoPath, loginPath } from './views.ts';

type Page = Context<AppEnv>;
export type RequestCms = (c: Page, url: string, init?: RequestInit) => Promise<Response>;
export type ReviewNotice = 'saved' | 'deleted' | 'invalid' | 'forbidden' | 'limited' | 'failed';
const reviewNotices = new Set<ReviewNotice>(['saved', 'deleted', 'invalid', 'forbidden', 'limited', 'failed']);

export const readReviewNotice = (value?: string) => reviewNotices.has(value as ReviewNotice) ? value as ReviewNotice : undefined;

// Reviews and wishlists are optional; a site without the engagement tables still renders its course pages.
export function engagementClient(requestCms: RequestCms, c: Page) {
  const url = (path: string) => new URL(engagementApi + path, c.req.url).href;
  const read = async <T>(path: string): Promise<T | null> => {
    try {
      const response = await requestCms(c, url(path));
      return response.ok ? (await response.json() as { data: T }).data : null;
    } catch {
      return null;
    }
  };
  const send = (path: string, body: unknown = {}) => requestCms(c, url(path), {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
  });
  const slugPath = (slug: string) => `/courses/${encodeURIComponent(slug)}`;
  return {
    stats: async (slug?: string) => await read<Record<string, CourseStats>>(slug ? `/courses?${new URLSearchParams({ slug })}` : '/courses') ?? {},
    latestReviews: async (limit: number) => await read<LatestReview[]>(`/reviews?limit=${limit}`) ?? [],
    reviews: async (slug: string, page: number) => {
      try {
        const response = await requestCms(c, url(`${slugPath(slug)}/reviews?page=${page}`));
        return response.ok ? await response.json() as { data: ReviewPage; meta: { page: number; totalPages: number } } : null;
      } catch {
        return null;
      }
    },
    wishlist: () => read<WishlistCourse[]>('/me/wishlist'),
    setWishlist: (slug: string, wishlisted: boolean) => send(`${slugPath(slug)}/wishlist`, { wishlisted }),
    saveReview: (slug: string, rating: number, body: string) => send(`${slugPath(slug)}/reviews`, { rating, body }),
    deleteReview: (slug: string) => send(`${slugPath(slug)}/reviews/delete`),
  };
}

const safeReturn = (value: unknown, fallback: string) =>
  typeof value === 'string' && value.startsWith('/') && !value.startsWith('//') && !/[\\\u0000-\u001f\u007f]/.test(value) ? value : fallback;

export function registerEngagementRoutes(app: Hono<AppEnv>, requestCms: RequestCms) {
  const sameOrigin = (c: Page) => c.req.header('Origin') === new URL(c.req.url).origin;
  const signIn = (c: Page, returnTo: string) =>
    c.redirect(c.env?.JORIPLMS_SAMPLE_PREVIEW === '1' ? demoPath(returnTo) : loginPath(returnTo), 303);
  const reviewRedirect = (c: Page, slug: string, notice: ReviewNotice) =>
    c.redirect(`${coursePath(slug)}?review=${notice}#reviews`, 303);

  app.post('/courses/:slug/wishlist', async c => {
    const slug = c.req.param('slug');
    if (!sameOrigin(c)) return c.text('요청 출처를 확인해 주세요.', 403);
    const wantsJson = (c.req.header('Accept') ?? '').includes('application/json');
    const form = await c.req.parseBody();
    const returnTo = safeReturn(form.returnTo, coursePath(slug));
    const result = await engagementClient(requestCms, c).setWishlist(slug, form.wishlisted === '1');
    if (wantsJson) {
      const body = result.ok ? await result.json() as { data: unknown } : { error: result.status === 401 ? 'login_required' : 'unavailable' };
      return c.json(result.status === 401 ? { ...body, login: c.env?.JORIPLMS_SAMPLE_PREVIEW === '1' ? demoPath(returnTo) : loginPath(returnTo) } : body,
        result.ok ? 200 : result.status === 401 || result.status === 404 || result.status === 429 ? result.status : 503, { 'Cache-Control': 'private, no-store' });
    }
    if (result.status === 401) return signIn(c, returnTo);
    return c.redirect(returnTo, 303);
  });

  app.post('/courses/:slug/reviews', async c => {
    const slug = c.req.param('slug');
    if (!sameOrigin(c)) return c.text('요청 출처를 확인해 주세요.', 403);
    const form = await c.req.parseBody();
    const result = await engagementClient(requestCms, c).saveReview(slug, Number(form.rating), String(form.body ?? ''));
    if (result.status === 401) return signIn(c, `${coursePath(slug)}#reviews`);
    const notice: ReviewNotice = result.ok ? 'saved' : result.status === 400 ? 'invalid' : result.status === 403 ? 'forbidden'
      : result.status === 429 ? 'limited' : 'failed';
    return reviewRedirect(c, slug, notice);
  });

  app.post('/courses/:slug/reviews/delete', async c => {
    const slug = c.req.param('slug');
    if (!sameOrigin(c)) return c.text('요청 출처를 확인해 주세요.', 403);
    const result = await engagementClient(requestCms, c).deleteReview(slug);
    if (result.status === 401) return signIn(c, `${coursePath(slug)}#reviews`);
    return reviewRedirect(c, slug, result.ok ? 'deleted' : 'failed');
  });
}
