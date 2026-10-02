import type { Context } from 'hono';
import { moduleIsEnabled } from './modules.ts';
import {
  hasPermission,
  permissionForModule,
  type AdminPermission,
} from './permissions.ts';
import { readAdminSession } from '../security.ts';
import type { AppEnv } from '../types.ts';

export async function requireModulePage(c: Context<AppEnv>, moduleId: string) {
  const enabledModules = c.get('enabledModuleIds');
  if (!(enabledModules ? enabledModules.has(moduleId) : moduleIsEnabled(moduleId))) return c.notFound();
  const actor = c.get('adminActor') || await readAdminSession(c);
  if (!actor) return c.redirect('/admin/login');
  c.set('adminActor', actor);
  const permission = permissionForModule(moduleId, 'read');
  if (permission && !hasPermission(actor.role, permission)) {
    return c.text('이 기능을 사용할 권한이 없습니다.', 403);
  }
  return null;
}

export function requireEnabledModule(c: Context<AppEnv>, moduleId: string) {
  const enabled = c.get('enabledModuleIds');
  if (!(enabled ? enabled.has(moduleId) : moduleIsEnabled(moduleId))) return c.json({ error: 'module_disabled' }, 404);
  const permission = permissionForModule(
    moduleId,
    ['GET', 'HEAD'].includes(c.req.method) ? 'read' : 'manage',
  );
  return permission ? requireApiPermission(c, permission) : null;
}

export function requireApiPermission(c: Context<AppEnv>, permission: AdminPermission) {
  const actor = c.get('adminActor');
  if (!actor) return c.json({ error: 'login_required' }, 401);
  if (!hasPermission(actor.role, permission)) {
    return c.json({ error: 'permission_denied', message: '이 작업을 수행할 권한이 없습니다.' }, 403);
  }
  return null;
}

export async function requirePagePermission(c: Context<AppEnv>, permission: AdminPermission) {
  const actor = c.get('adminActor') || await readAdminSession(c);
  if (!actor) return c.redirect('/admin/login');
  c.set('adminActor', actor);
  if (!hasPermission(actor.role, permission)) return c.text('이 기능을 사용할 권한이 없습니다.', 403);
  return null;
}
