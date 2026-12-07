export const cmsConfig = {
  id: 'joriplms',
  name: 'JoripLMS',
  adminTitle: 'JoripCMS',
  adminDescription: '강좌·차시·수강생 관리',
  adminBaseUrl: 'https://joriplms.joripspace.run/admin',
  emailDomain: 'joriplms.joripspace.run',
  lmsVideoProviders: ['youtube', 'vimeo', 'cloudflare-stream'],
  modules: [
    'dashboard',
    'users',
    'inquiries',
    'cases',
    'faqs',
    'posts',
    'forms',
    'shop',
    'lms',
    'media',
    'audit',
    'operations',
    'modules',
    'settings',
  ],
} as const;

export type CmsModuleId = (typeof cmsConfig.modules)[number];

