export const siteConfig = {
  id: 'new-site',
  name: '새 사이트',
  adminTitle: '운영센터',
  adminDescription: '사이트 운영 및 콘텐츠 관리',
  modules: [
    'dashboard',
    'users',
    'posts',
    'media',
    'audit',
    'operations',
    'modules',
    'settings',
    // 'shop',
    // 'lms',
    // 'shop-lms',
  ],
} as const;

export type SiteModuleId = (typeof siteConfig.modules)[number];
