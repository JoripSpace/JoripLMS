export const cmsConfig = {
  id: 'new-site',
  name: '새 사이트',
  adminTitle: 'JoripCMS',
  adminDescription: '사이트 운영 및 콘텐츠 관리',
  adminBaseUrl: '',
  emailDomain: 'new-site.example',
  lmsVideoProviders: ['youtube', 'vimeo'],
  modules: [
    'dashboard',
    'users',
    'posts',
    'forms',
    'media',
    'audit',
    'operations',
    'modules',
    'settings',
  ],
} as const;

export type CmsModuleId = (typeof cmsConfig.modules)[number];

