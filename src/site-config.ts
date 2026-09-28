export const siteConfig = {
  id: 'jorip-admin',
  name: 'Jorip Admin',
  adminTitle: '관리자',
  adminDescription: '운영 센터',
  modules: [
    'dashboard',
    'users',
    'inquiries',
    'posts',
    'media',
    'shop',
    'lms',
    'shop-lms',
    'operations',
    'modules',
    'settings',
  ],
} as const;

export type SiteModuleId = (typeof siteConfig.modules)[number];
