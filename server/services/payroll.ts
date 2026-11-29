import { eq } from 'drizzle-orm';
import type { z } from 'zod';
import { audit } from '../audit';
import { requireDelete, requirePerm, type Auth } from '../auth/guard';
import { employees, getDb } from '../db';
import { getSettings } from '../db/queries';
import { HttpError } from '../http';
import { salaryMinor, toMinor } from '../money';
import type { newEmployeeSchema } from '../schemas';

const actor = (a: Auth) => ({ id: a.user.id, name: a.user.name, role: a.user.role });

export async function addEmployee(auth: Auth, input: z.infer<typeof newEmployeeSchema>) {
  requirePerm(auth, 'payroll', 'добавление сотрудников');
  return getDb().transaction(async (tx) => {
    const [emp] = await tx
      .insert(employees)
      .values({
        name: input.name,
        position: input.position,
        grossMinor: toMinor(input.gross),
        isPensioner: input.isPensioner,
        deductionMinor: toMinor(input.deduction),
      })
      .returning();
    await audit(tx, actor(auth), 'CREATE', 'ФОТ', `Добавлен сотрудник ${emp.name}`);
    return { id: emp.id };
  });
}

export async function deleteEmployee(auth: Auth, id: string) {
  await requireDelete(auth, `сотрудника #${id}`);
  await getDb().transaction(async (tx) => {
    const deleted = await tx.delete(employees).where(eq(employees.id, id)).returning({ id: employees.id });
    if (deleted.length === 0) throw new HttpError(404, 'Сотрудник не найден');
    await audit(tx, actor(auth), 'DELETE', 'ФОТ', `Удален сотрудник #${id}`);
  });
}

// TODO: posting payroll to the ledger is not implemented, same as in the original prototype:
// accounts 7110 / 3130 / 3510 are listed there, but their debit/credit pairs are not defined.
// For now this only calculates the totals and writes an audit record.
export async function calculatePayroll(auth: Auth) {
  requirePerm(auth, 'payroll', 'расчёт зарплаты');
  const db = getDb();
  const s = await getSettings(db);
  const rows = await db.select().from(employees);
  const totals = rows.reduce(
    (acc, e) => {
      const d = salaryMinor(e.grossMinor, e.isPensioner, e.deductionMinor, s.firmSfBps);
      return { gross: acc.gross + d.gross, net: acc.net + d.net, sfFirm: acc.sfFirm + d.sfFirm };
    },
    { gross: 0, net: 0, sfFirm: 0 },
  );
  await audit(db, actor(auth), 'PAYROLL', 'ФОТ', `Рассчитана ведомость: СФ ${s.firmSfBps / 100}%, вычет ${s.standardDeductionMinor / 100} сом`);
  return { employees: rows.length, gross: totals.gross / 100, net: totals.net / 100, sfFirm: totals.sfFirm / 100 };
}
