import { describe, expect, it } from 'vitest';
import { DEFAULT_PERMISSIONS } from '@/lib/constants';
import { canSeeTab } from '@/lib/access';
import { normalizePermissions } from '@/server/services/settings';

describe('normalizePermissions', () => {
  it('the administrator always keeps every permission', () => {
    const bad = structuredClone(DEFAULT_PERMISSIONS);
    bad.admin.audit = false;
    bad.admin.deleteOp = false;
    expect(Object.values(normalizePermissions(bad).admin).every(Boolean)).toBe(true);
  });

  it('only the administrator can manage users or delete records', () => {
    const bad = structuredClone(DEFAULT_PERMISSIONS);
    for (const r of ['director', 'accountant', 'manager'] as const) {
      bad[r].userManage = true;
      bad[r].deleteOp = true;
    }
    const fixed = normalizePermissions(bad);
    for (const r of ['director', 'accountant', 'manager'] as const) {
      expect(fixed[r].userManage).toBe(false);
      expect(fixed[r].deleteOp).toBe(false);
    }
  });

  it('keeps ordinary module permissions as configured', () => {
    const p = structuredClone(DEFAULT_PERMISSIONS);
    p.manager.principal = true;
    expect(normalizePermissions(p).manager.principal).toBe(true);
  });
});

describe('canSeeTab', () => {
  it('follows the matrix; the permissions tab is admin-only', () => {
    expect(canSeeTab('ledger', 'manager', DEFAULT_PERMISSIONS.manager)).toBe(false);
    expect(canSeeTab('students', 'manager', DEFAULT_PERMISSIONS.manager)).toBe(true);
    expect(canSeeTab('audit', 'director', DEFAULT_PERMISSIONS.director)).toBe(true);
    expect(canSeeTab('permissions', 'director', DEFAULT_PERMISSIONS.director)).toBe(false);
    expect(canSeeTab('permissions', 'admin', DEFAULT_PERMISSIONS.admin)).toBe(true);
  });
});
