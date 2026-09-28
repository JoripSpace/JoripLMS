export const siteConfig = {
  id: 'jorip-admin',
  name: 'Jorip Admin',
  adminTitle: 'JoripSpace 관리자',
  adminDescription: '서비스 운영 및 콘텐츠 관리',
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
