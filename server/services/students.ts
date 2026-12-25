import { eq, sql } from 'drizzle-orm';
import type { z } from 'zod';
import { accountCode } from '@/lib/calc';
import { fmtInt } from '@/lib/format';
import { audit } from '../audit';
import { requireDelete, requirePerm, type Auth } from '../auth/guard';
import { getDb, principalAllocations, studentPayments, students, type Executor } from '../db';
import { getSettings } from '../db/queries';
import { HttpError } from '../http';
import { kgsToRub, rubToKgs, toMajor, toMinor } from '../money';
import type { newStudentSchema, paymentSchema } from '../schemas';
import { today } from '../time';
import { getAccount, moveMoney, postLedger, requireKgsAccount } from './ledger';

const actor = (a: Auth) => ({ id: a.user.id, name: a.user.name, role: a.user.role });

async function postPayment(
  tx: Executor,
  student: { id: string; name: string; kgsCostMinor: number },
  kgsMinor: number,
  accountId: string,
  rateE4: number,
) {
  const acc = await getAccount(tx, accountId);
  requireKgsAccount(acc);
  if (!(kgsMinor > 0)) throw new HttpError(422, 'Сумма оплаты должна быть больше нуля');

  // Lock the student row so two parallel payments cannot overpay the same debt.
  await tx.select({ id: students.id }).from(students).where(eq(students.id, student.id)).for('update');
  const [{ paid }] = await tx
    .select({ paid: sql<number>`coalesce(sum(${studentPayments.kgsMinor}), 0)::float8` })
    .from(studentPayments)
    .where(eq(studentPayments.studentId, student.id));
  const debt = student.kgsCostMinor - paid;
  if (kgsMinor > debt) throw new HttpError(422, `Сумма превышает долг ученика (${fmtInt(toMajor(debt))} сом)`);

  await tx.insert(studentPayments).values({
    studentId: student.id,
    date: today(),
    kgsMinor,
    rubMinor: kgsToRub(kgsMinor, rateE4),
    rateE4,
    accountId,
  });
  await postLedger(tx, [
    {
      dt: accountCode(acc.type),
      kt: '1210',
      amountMinor: kgsMinor,
      description: `Поступление оплаты за обучение от студента ${student.name}`,
      doc: acc.type === 'bank' ? 'Банк выписка' : 'ПКО',
    },
  ]);
  await moveMoney(tx, accountId, kgsMinor);
}

export async function addStudent(auth: Auth, input: z.infer<typeof newStudentSchema>) {
  requirePerm(auth, 'students', 'добавление учеников');
  return getDb().transaction(async (tx) => {
    const s = await getSettings(tx);
    const kgsCostMinor = rubToKgs(toMinor(input.rubCost), s.currencyRateE4);
    const initial = toMinor(input.initialPayKgs);
    if (initial > kgsCostMinor) throw new HttpError(422, 'Первичная оплата превышает стоимость курса');
    if (initial > 0 && !input.accountId) throw new HttpError(422, 'Выберите счёт для первичной оплаты');

    const [student] = await tx
      .insert(students)
      .values({
        name: input.name,
        phone: input.phone,
        course: input.course,
        rubCostMinor: toMinor(input.rubCost),
        kgsCostMinor,
        date: today(),
      })
      .returning();

    await postLedger(tx, [
      { dt: '1210', kt: '3110', amountMinor: kgsCostMinor, description: `Начислена стоимость курса студенту ${student.name}`, doc: 'Договор' },
    ]);
    if (initial > 0) await postPayment(tx, student, initial, input.accountId!, s.currencyRateE4);
    await audit(tx, actor(auth), 'CREATE', 'Ученики', `Добавлен ${student.name}`);
    return { id: student.id };
  });
}

export async function recordPayment(auth: Auth, studentId: string, input: z.infer<typeof paymentSchema>) {
  requirePerm(auth, 'students', 'приём оплаты');
  await getDb().transaction(async (tx) => {
    const s = await getSettings(tx);
    const [student] = await tx.select().from(students).where(eq(students.id, studentId));
    if (!student) throw new HttpError(404, 'Ученик не найден');
    const kgsMinor = toMinor(input.kgs);
    await postPayment(tx, student, kgsMinor, input.accountId, s.currencyRateE4);
    await audit(tx, actor(auth), 'PAYMENT', 'Ученики', `Принята оплата ${fmtInt(input.kgs)} сом от ${student.name}`);
  });
}

export async function deleteStudent(auth: Auth, id: string) {
  await requireDelete(auth, `студента #${id}`);
  await getDb().transaction(async (tx) => {
    await tx.select({ id: students.id }).from(students).where(eq(students.id, id)).for('update');
    const [split] = await tx.select().from(principalAllocations).where(eq(principalAllocations.studentId, id)).limit(1);
    if (split) throw new HttpError(409, 'Нельзя удалить студента с расчётами по принципалу');
    const [{ n }] = await tx
      .select({ n: sql<number>`count(*)::int` })
      .from(studentPayments)
      .where(eq(studentPayments.studentId, id));
    if (n > 0) throw new HttpError(409, 'Нельзя удалить ученика с проведёнными оплатами');
    const deleted = await tx.delete(students).where(eq(students.id, id)).returning({ id: students.id });
    if (deleted.length === 0) throw new HttpError(404, 'Ученик не найден');
    await audit(tx, actor(auth), 'DELETE', 'Ученики', `Удален студент #${id}`);
  });
}
