// Shared runtime compatibility adapter. Keep project values in
// cms/cms.config.ts so template updates do not overwrite them.
export { cmsConfig as siteConfig } from '../cms/cms.config.ts';
export type { CmsModuleId as SiteModuleId } from '../cms/cms.config.ts';

