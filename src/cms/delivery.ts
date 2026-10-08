import type { Hono } from 'hono';
import { getBoard, listBoards, publicPostClause } from '../modules/posts/boards.ts';
import { sanitizeRichText } from '../modules/posts/rich-text.ts';
import { siteConfig } from '../site-config.ts';
import type { AppEnv } from '../types.ts';
import {
  CMS_API_VERSION,
  type CmsBoard,
  type CmsPaginatedResponse,
  type CmsPost,
  type CmsPostSummary,
  type CmsProduct,
  type CmsProductDetail,
  type CmsProductVariant,
  type CmsResponse,
  type CmsSite,
} from './contracts.ts';

const PUBLIC_SETTING_KEYS = [
  'phone',
  'email',
  'kakao_url',
  'office_hours',
  'map_url',
  'terms_title',
  'terms_version',
  'terms_content',
  'privacy_title',
  'privacy_version',
  'privacy_content',
] as const;

type PublicPostRow = {
  id: number;
  slug: string;
  board: string;
  type: string;
  category: string | null;
  title: string;
  excerpt: string | null;
  body: string;
  image_key: string | null;
  image_alt: string | null;
  seo_title: string | null;
  seo_description: string | null;
  published_at: number | null;
  scheduled_at: number | null;
  created_at: number;
  updated_at: number;
};

function withDeliveryCache(c: { header(name: string, value: string): void }) {
  c.header('Cache-Control', 'public, max-age=30, s-maxage=300, stale-while-revalidate=600');
}

function response<T>(data: T): CmsResponse<T> {
  return { data, meta: { apiVersion: CMS_API_VERSION } };
}

function positiveInteger(value: string | undefined, fallback: number, maximum: number) {
  const parsed = Number.parseInt(value || '', 10);
  return Number.isSafeInteger(parsed) && parsed > 0 ? Math.min(parsed, maximum) : fallback;
}

function postSummary(row: PublicPostRow): CmsPostSummary {
  return {
    id: row.id,
    slug: row.slug,
    board: row.board,
    type: row.type,
    category: row.category || '',
    title: row.title,
    excerpt: row.excerpt || '',
    imageKey: row.image_key || '',
    imageAlt: row.image_alt || '',
    publishedAt: Number(row.published_at || row.scheduled_at || row.created_at),
    updatedAt: Number(row.updated_at),
  };
}

function postDetail(row: PublicPostRow): CmsPost {
  return {
    ...postSummary(row),
    bodyHtml: sanitizeRichText(row.body),
    seoTitle: row.seo_title || '',
    seoDescription: row.seo_description || '',
  };
}

function boardContract(board: Awaited<ReturnType<typeof getBoard>> & object): CmsBoard {
  return {
    slug: board.slug,
    name: board.name,
    type: board.board_type,
    description: board.description,
    categoriesEnabled: board.categories_enabled === 1,
    commentsEnabled: board.comments_enabled === 1,
    searchEnabled: board.search_enabled === 1,
    postsPerPage: board.posts_per_page,
    seoTitle: board.seo_title,
    seoDescription: board.seo_description,
  };
}

type PublicProductRow = {
  id: string;
  sku: string | null;
  slug: string;
  name: string;
  description: string;
  price: number;
  compare_at_price: number | null;
  product_type: string;
  requires_shipping: number;
  stock_quantity: number;
  reserved_quantity: number;
  image_key: string | null;
  seo_title: string | null;
};

function productContract(item: PublicProductRow): CmsProduct {
  return {
    id: item.id,
    sku: item.sku || '',
    slug: item.slug,
    name: item.name,
    description: item.description,
    price: item.price,
    compareAtPrice: item.compare_at_price,
    productType: item.product_type,
    requiresShipping: item.requires_shipping === 1,
    availableQuantity: Math.max(0, item.stock_quantity - item.reserved_quantity),
    imageKey: item.image_key || '',
    seoTitle: item.seo_title || '',
  };
}

export function registerCmsDeliveryApi(app: Hono<AppEnv>) {
  app.get('/api/cms/v1', (c) => {
    withDeliveryCache(c);
    return c.json(response({
      version: CMS_API_VERSION,
      resources: ['site', 'boards', 'posts', 'products'],
    }));
  });

  app.get('/api/cms/v1/site', async (c) => {
    const placeholders = PUBLIC_SETTING_KEYS.map(() => '?').join(',');
    const result = await c.env.DB.prepare(
      `SELECT setting_key,setting_value FROM site_settings WHERE setting_key IN (${placeholders})`,
    ).bind(...PUBLIC_SETTING_KEYS).all<{ setting_key: string; setting_value: string }>();
    const settings = Object.fromEntries(result.results.map((item) => [item.setting_key, item.setting_value]));
    const data: CmsSite = { id: siteConfig.id, name: siteConfig.name, settings };
    withDeliveryCache(c);
    return c.json(response(data));
  });

  app.get('/api/cms/v1/boards', async (c) => {
    const boards = (await listBoards(c.env.DB, false))
      .filter((board) => board.member_only !== 1)
      .map(boardContract);
    withDeliveryCache(c);
    return c.json(response(boards));
  });

  app.get('/api/cms/v1/boards/:slug/posts', async (c) => {
    const board = await getBoard(c.env.DB, c.req.param('slug'));
    if (!board || board.member_only === 1) return c.json({ error: 'not_found' }, 404);
    const page = positiveInteger(c.req.query('page'), 1, 10_000);
    const pageSize = positiveInteger(c.req.query('pageSize'), board.posts_per_page, 100);
    const search = board.search_enabled === 1 ? (c.req.query('q') || '').trim().slice(0, 100) : '';
    const clause = publicPostClause(board.slug);
    const where = [clause.sql];
    const values: Array<string | number> = [...clause.values];
    if (search) {
      where.push('(instr(lower(title),lower(?))>0 OR instr(lower(COALESCE(excerpt,\'\')),lower(?))>0)');
      values.push(search, search);
    }
    const predicate = where.join(' AND ');
    const [rows, count] = await Promise.all([
      c.env.DB.prepare(
        `SELECT id,slug,board,type,category,title,excerpt,body,image_key,image_alt,seo_title,seo_description,
          published_at,scheduled_at,created_at,updated_at
         FROM posts WHERE ${predicate}
         ORDER BY updated_at DESC,id DESC LIMIT ? OFFSET ?`,
      ).bind(...values, pageSize, (page - 1) * pageSize).all<PublicPostRow>(),
      c.env.DB.prepare(`SELECT COUNT(*) count FROM posts WHERE ${predicate}`)
        .bind(...values).first<{ count: number }>(),
    ]);
    const total = Number(count?.count || 0);
    const payload: CmsPaginatedResponse<CmsPostSummary> = {
      data: rows.results.map(postSummary),
      meta: {
        apiVersion: CMS_API_VERSION,
        page,
        pageSize,
        total,
        totalPages: Math.max(1, Math.ceil(total / pageSize)),
      },
    };
    withDeliveryCache(c);
    return c.json(payload);
  });

  app.get('/api/cms/v1/boards/:slug/posts/:postSlug', async (c) => {
    const board = await getBoard(c.env.DB, c.req.param('slug'));
    if (!board || board.member_only === 1) return c.json({ error: 'not_found' }, 404);
    const clause = publicPostClause(board.slug);
    const row = await c.env.DB.prepare(
      `SELECT id,slug,board,type,category,title,excerpt,body,image_key,image_alt,seo_title,seo_description,
        published_at,scheduled_at,created_at,updated_at
       FROM posts WHERE ${clause.sql} AND slug=? LIMIT 1`,
    ).bind(...clause.values, c.req.param('postSlug')).first<PublicPostRow>();
    if (!row) return c.json({ error: 'not_found' }, 404);
    withDeliveryCache(c);
    return c.json(response(postDetail(row)));
  });

  app.get('/api/cms/v1/products', async (c) => {
    if (!c.get('enabledModuleIds').has('shop')) return c.json({ error: 'not_found' }, 404);
    const rows = await c.env.DB.prepare(
      `SELECT id,sku,slug,name,description,price,compare_at_price,product_type,requires_shipping,
        stock_quantity,reserved_quantity,image_key,seo_title
       FROM products WHERE status='active' ORDER BY created_at DESC`,
    ).all<PublicProductRow>();
    const products: CmsProduct[] = rows.results.map(productContract);
    withDeliveryCache(c);
    return c.json(response(products));
  });

  app.get('/api/cms/v1/products/:slug', async (c) => {
    if (!c.get('enabledModuleIds').has('shop')) return c.json({ error: 'not_found' }, 404);
    const item = await c.env.DB.prepare(
      `SELECT id,sku,slug,name,description,price,compare_at_price,product_type,requires_shipping,
        stock_quantity,reserved_quantity,image_key,seo_title
       FROM products WHERE slug=? AND status='active' LIMIT 1`,
    ).bind(c.req.param('slug')).first<PublicProductRow>();
    if (!item) return c.json({ error: 'not_found' }, 404);
    const variants = await c.env.DB.prepare(
      `SELECT id,sku,option_values_json,price_adjustment,stock_quantity,reserved_quantity
       FROM product_variants WHERE product_id=? AND status='active' ORDER BY created_at`,
    ).bind(item.id).all<{
      id: string; sku: string | null; option_values_json: string; price_adjustment: number;
      stock_quantity: number; reserved_quantity: number;
    }>();
    const publicVariants: CmsProductVariant[] = variants.results.map((variant) => ({
      id: variant.id,
      sku: variant.sku || '',
      options: JSON.parse(variant.option_values_json) as Record<string, string>,
      priceAdjustment: variant.price_adjustment,
      availableQuantity: Math.max(0, variant.stock_quantity - variant.reserved_quantity),
    }));
    const data: CmsProductDetail = { ...productContract(item), variants: publicVariants };
    withDeliveryCache(c);
    return c.json(response(data));
  });
}
