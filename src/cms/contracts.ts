export const CMS_API_VERSION = 'v1' as const;

export type CmsApiVersion = typeof CMS_API_VERSION;

export type CmsResponse<T> = {
  data: T;
  meta: {
    apiVersion: CmsApiVersion;
  };
};

export type CmsPaginatedResponse<T> = CmsResponse<T[]> & {
  meta: CmsResponse<unknown>['meta'] & {
    page: number;
    pageSize: number;
    total: number;
    totalPages: number;
    facets: Record<string,string[]>;
  };
};

export type CmsSite = {
  id: string;
  name: string;
  settings: Record<string, string>;
};

export type CmsBoard = {
  slug: string;
  name: string;
  type: string;
  description: string;
  categoriesEnabled: boolean;
  commentsEnabled: boolean;
  searchEnabled: boolean;
  postsPerPage: number;
  seoTitle: string;
  seoDescription: string;
  attachments?: Array<{name:string;url:string;mimeType:string;size:number}>;
};

export type CmsPostSummary = {
  fields: Record<string,string>;
  id: number;
  slug: string;
  board: string;
  type: string;
  category: string;
  title: string;
  excerpt: string;
  imageKey: string;
  imageAlt: string;
  publishedAt: number;
  updatedAt: number;
};

export type CmsPost = CmsPostSummary & {
  bodyHtml: string;
  seoTitle: string;
  seoDescription: string;
};

export type CmsProduct = {
  id: string;
  sku: string;
  slug: string;
  name: string;
  description: string;
  price: number;
  compareAtPrice: number | null;
  productType: string;
  requiresShipping: boolean;
  availableQuantity: number;
  imageKey: string;
  seoTitle: string;
};

export type CmsProductVariant = {
  id: string;
  sku: string;
  options: Record<string, string>;
  priceAdjustment: number;
  availableQuantity: number;
};

export type CmsProductDetail = CmsProduct & {
  variants: CmsProductVariant[];
};
