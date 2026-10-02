export const siteConfig = {
  id: 'tax-office',
  name: '세무사 이재홍 사무소',
  adminTitle: 'JoripCMS',
  adminDescription: '홈페이지 운영 및 콘텐츠 관리',
  adminBaseUrl: 'https://jorip-admin.joripspace.run/admin',
  emailDomain: 'jorip-admin.joripspace.run',
  modules: [
    'dashboard',
    'users',
    'inquiries',
    'cases',
    'faqs',
    'posts',
    'shop',
    'lms',
    'shop-lms',
    'media',
    'audit',
    'operations',
    'modules',
    'settings',
  ],
} as const;

export type SiteModuleId = (typeof siteConfig.modules)[number];
