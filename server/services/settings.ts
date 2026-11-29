import { eq } from 'drizzle-orm';
import type { z } from 'zod';
import { DEFAULT_PERMISSIONS } from '@/lib/constants';
import type { Permissions } from '@/lib/types';
import { audit } from '../audit';
import { requirePerm, type Auth } from '../auth/guard';
import { getDb, settings } from '../db';
import { getSettings } from '../db/queries';
import { HttpError } from '../http';
import { pctToBps, rateFromE4, rateToE4, toMajor, toMinor } from '../money';
import { fetchNbkrRate } from '../rate';
import type { settingsSchema } from '../schemas';

const actor = (a: Auth) => ({ id: a.user.id, name: a.user.name, role: a.user.role });

function requireSettingsAccess(auth: Auth) {
  if (!auth.perms.payroll && !auth.perms.taxes) throw new HttpError(403, 'Нет доступа: изменение параметров');
}

export async function updateSettings(auth: Auth, input: z.infer<typeof settingsSchema>) {
  requireSettingsAccess(auth);
  await getDb().transaction(async (tx) => {
    await getSettings(tx, true);
    await tx
      .update(settings)
      .set({
        firmSfBps: pctToBps(input.firmSfRate),
        standardDeductionMinor: toMinor(input.standardDeduction),
        agentTaxBps: pctToBps(input.agentTaxRate),
        currencyRateE4: rateToE4(input.currencyRate),
      })
      .where(eq(settings.id, 1));
    await audit(
      tx,
      actor(auth),
      'CONFIG',
      'Настройки',
      `СФ фирмы ${input.firmSfRate}%, спецвычет ${input.standardDeduction} сом, налог ${input.agentTaxRate}%, курс ${input.currencyRate}`,
    );
  });
}

/**
 * Some rules are not configurable by anyone: the administrator always keeps every permission,
 * and only the administrator may manage users or delete records.
 */
export function normalizePermissions(p: Permissions): Permissions {
  const locked = DEFAULT_PERMISSIONS.admin;
  return {
    admin: { ...locked },
    director: { ...p.director, userManage: false, deleteOp: false },
    accountant: { ...p.accountant, userManage: false, deleteOp: false },
    manager: { ...p.manager, userManage: false, deleteOp: false },
  };
}

export async function savePermissions(auth: Auth, input: Permissions) {
  requirePerm(auth, 'userManage', 'изменение прав доступа');
  await getDb().transaction(async (tx) => {
    await getSettings(tx, true);
    await tx.update(settings).set({ permissions: normalizePermissions(input) }).where(eq(settings.id, 1));
    await audit(tx, actor(auth), 'CONFIG', 'Права доступа', 'Обновлена матрица прав ролей');
  });
}

export async function refreshRate(auth: Auth) {
  requireSettingsAccess(auth);
  let rate: number;
  try {
    rate = await fetchNbkrRate();
  } catch (e) {
    console.error('[rate] NBKR fetch failed', e);
    throw new HttpError(502, 'Не удалось получить курс НБКР. Укажите курс вручную в параметрах.');
  }
  const e4 = rateToE4(rate);
  await getDb().transaction(async (tx) => {
    await getSettings(tx, true);
    await tx.update(settings).set({ currencyRateE4: e4 }).where(eq(settings.id, 1));
    await audit(tx, actor(auth), 'CONFIG', 'Курс НБКР', `Курс RUB/KGS обновлён: ${rateFromE4(e4)}`);
  });
  return { rate: rateFromE4(e4) };
}

export { toMajor };
