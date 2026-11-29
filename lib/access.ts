import type { PermKey, Role, RolePerms, TabId } from './types';

export function canSeeTab(tab: TabId, role: Role, perms: RolePerms): boolean {
  switch (tab) {
    case 'dashboard':
    case 'users':
      return true;
    case 'permissions':
      return role === 'admin';
    default:
      return perms[tab as PermKey];
  }
}
