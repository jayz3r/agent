import type { PermKey, Permissions, RolePerms } from '@/lib/types';
import { audit } from '../audit';
import { getDb } from '../db';
import { getSettings } from '../db/queries';
import { HttpError } from '../http';
import { currentUser, type SessionUser } from './session';

export interface Auth {
  user: SessionUser;
  perms: RolePerms;
  permissions: Permissions;
}

export async function requireAuth(): Promise<Auth> {
  const user = await currentUser();
  if (!user) throw new HttpError(401, 'Требуется вход');
  const { permissions } = await getSettings(getDb());
  return { user, perms: permissions[user.role], permissions };
}

export function requirePerm(auth: Auth, key: PermKey, what: string) {
  if (!auth.perms[key]) throw new HttpError(403, `Нет доступа: ${what}`);
}

/** Deleting is reserved for roles with `deleteOp`. A refused attempt is itself written to the audit log. */
export async function requireDelete(auth: Auth, what: string) {
  if (auth.perms.deleteOp) return;
  await audit(getDb(), { id: auth.user.id, name: auth.user.name, role: auth.user.role }, 'REJECTED_DELETE', 'Безопасность', `${auth.user.name} пытался удалить: ${what}`);
  throw new HttpError(403, 'Отказ: Удаление записей разрешено строго Администратору!');
}
