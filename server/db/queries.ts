import { eq } from 'drizzle-orm';
import { HttpError } from '../http';
import { settings, type Executor } from './index';

/** Company settings (single row). `lock` serializes concurrent changes and tax payments. */
export async function getSettings(ex: Executor, lock = false) {
  const q = ex.select().from(settings).where(eq(settings.id, 1));
  const [row] = lock ? await q.for('update') : await q;
  if (!row) throw new HttpError(500, 'Настройки не инициализированы: выполните pnpm db:seed');
  return row;
}
