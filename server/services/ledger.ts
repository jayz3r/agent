import { and, eq, sql } from 'drizzle-orm';
import { accounts, ledgerEntries, type Executor } from '../db';
import { HttpError } from '../http';
import { today } from '../time';

export interface NewEntry {
  dt: string;
  kt: string;
  amountMinor: number;
  description: string;
  doc: string;
}

export async function postLedger(ex: Executor, entries: NewEntry[]) {
  if (entries.length === 0) return;
  const date = today();
  await ex.insert(ledgerEntries).values(entries.map((e) => ({ ...e, date })));
}

export async function getAccount(ex: Executor, id: string) {
  const [acc] = await ex.select().from(accounts).where(eq(accounts.id, id));
  if (!acc) throw new HttpError(404, 'Счёт не найден');
  return acc;
}

/**
 * Atomic balance change. The conditional UPDATE means two parallel requests can never
 * overdraw an account (a DB CHECK constraint is a second line of defence).
 */
export async function moveMoney(ex: Executor, accountId: string, deltaMinor: number) {
  const [row] = await ex
    .update(accounts)
    .set({ balanceMinor: sql`${accounts.balanceMinor} + ${deltaMinor}` })
    .where(and(eq(accounts.id, accountId), sql`${accounts.balanceMinor} + ${deltaMinor} >= 0`))
    .returning({ id: accounts.id });
  if (!row) {
    await getAccount(ex, accountId); // 404 if it does not exist
    throw new HttpError(422, 'Недостаточно средств на счёте');
  }
}

export function requireKgsAccount(acc: { currency: string }) {
  if (acc.currency !== 'KGS') throw new HttpError(422, 'Выберите счёт в сомах');
}
