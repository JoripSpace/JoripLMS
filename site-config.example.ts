export const siteConfig = {
  id: 'new-site',
  name: '새 사이트',
  adminTitle: '운영센터',
  adminDescription: '사이트 운영 및 콘텐츠 관리',
  // 이메일 알림의 관리자 링크와 SMTP 식별자에 사용할 프로젝트별 값이다.
  adminBaseUrl: '',
  emailDomain: 'new-site.example',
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
