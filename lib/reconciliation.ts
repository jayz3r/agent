import type { PrincipalTx, Student, StudentPayment } from './types';

export const cents = (n: number) => Math.round(n * 100);
const empty = () => ({ cost: 0, opening: 0, paid: 0, sent: 0, reward: 0, closing: 0 });
export type Amounts = ReturnType<typeof empty>;
type Movement = { date: string; label: string; rate: number; rub: number; kgs?: number };
type Row = Amounts & { student: Student; debtKgs: number; movements: Movement[] };

/** All sums are in minor units. Each movement uses its own business date and recorded rate. */
export function reconcile(students: Student[], payments: StudentPayment[], txs: PrincipalTx[], from: string, to: string) {
  const byId = new Map<string, Row>();
  for (const student of students) {
    if (student.date <= to) byId.set(student.id, {
      ...empty(), student, cost: cents(student.rubCost), debtKgs: cents(student.kgsCost), movements: [],
    });
  }
  for (const p of payments) {
    const row = byId.get(p.studentId);
    if (!row || p.date > to) continue;
    row.debtKgs -= cents(p.kgs);
    if (p.date < from) row.opening += cents(p.rub);
    else {
      row.paid += cents(p.rub);
      row.movements.push({ date: p.date, label: 'Оплата студента', rate: p.rate, rub: p.rub, kgs: p.kgs });
    }
  }

  const unknown = empty();
  const pending: PrincipalTx[] = [];
  for (const t of txs) {
    if (t.date > to) continue;
    const send = t.type === 'send_to_principal';
    if (!send && t.date < from) continue;
    if (!t.allocations.length) pending.push(t);
    for (const part of t.allocations.length ? t.allocations : [{ studentId: '', rub: t.rub }]) {
      const row = byId.get(part.studentId);
      const amounts = row ?? unknown;
      if (t.date < from) amounts.opening -= cents(part.rub);
      else {
        amounts[send ? 'sent' : 'reward'] += cents(part.rub);
        row?.movements.push({ date: t.date, label: send ? 'Перевод в РФ' : 'Получено от принципала', rate: t.rate, rub: part.rub });
      }
    }
  }

  const rows = Array.from(byId.values()).filter(r => r.opening || r.movements.length);
  const total = empty();
  for (const r of rows) r.movements.sort((a, b) => a.date.localeCompare(b.date));
  for (const r of [...rows, unknown]) {
    r.closing = r.opening + r.paid - r.sent;
    for (const key of Object.keys(total) as (keyof Amounts)[]) total[key] += r[key];
  }
  return { rows, total, unknown, pending };
}
