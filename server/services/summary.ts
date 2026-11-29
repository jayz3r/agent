import { sql } from 'drizzle-orm';
import { MONTHS_SHORT } from '@/lib/format';
import type { Cashflow, Summary } from '@/lib/types';
import { employees, expenses, principalTransactions, studentPayments, students, taxPayments, type Executor } from '../db';
import { salaryMinor, toMajor } from '../money';
import { today } from '../time';

const f8 = <T extends number = number>(expr: ReturnType<typeof sql>) => sql<T>`coalesce(${expr}, 0)::float8`;

/** Dashboard numbers for every role: aggregates only, no individual records. */
export async function loadSummary(
  ex: Executor,
  s: { firmSfBps: number },
): Promise<{ summary: Summary; cashflow: Cashflow }> {
  const [studentRows, paidRows, principalAgg, monthly, employeeRows, [expenseAgg], [taxPaidAgg]] = await Promise.all([
    ex.select({ id: students.id, kgs: students.kgsCostMinor }).from(students),
    ex
      .select({ studentId: studentPayments.studentId, kgs: f8(sql`sum(${studentPayments.kgsMinor})`), rub: f8(sql`sum(${studentPayments.rubMinor})`) })
      .from(studentPayments)
      .groupBy(studentPayments.studentId),
    ex
      .select({
        type: principalTransactions.type,
        rub: f8(sql`sum(${principalTransactions.rubMinor})`),
        kgs: f8(sql`sum(${principalTransactions.kgsMinor})`),
        tax: f8(sql`sum(${principalTransactions.taxAccruedMinor})`),
      })
      .from(principalTransactions)
      .groupBy(principalTransactions.type),
    ex
      .select({
        ym: sql<string>`to_char(${principalTransactions.date}, 'YYYY-MM')`,
        type: principalTransactions.type,
        kgs: f8(sql`sum(${principalTransactions.kgsMinor})`),
      })
      .from(principalTransactions)
      .groupBy(sql`1`, principalTransactions.type),
    ex.select().from(employees),
    ex.select({ total: f8(sql`sum(${expenses.amountMinor})`) }).from(expenses),
    ex.select({ total: f8(sql`sum(${taxPayments.amountMinor})`) }).from(taxPayments),
  ]);

  const paidKgs = new Map(paidRows.map((r) => [r.studentId, r.kgs]));
  const receivable = studentRows.reduce((acc, st) => acc + Math.max(0, st.kgs - (paidKgs.get(st.id) ?? 0)), 0);

  const collectedRub = paidRows.reduce((acc, r) => acc + r.rub, 0);
  const sentRub = principalAgg.find((r) => r.type === 'send_to_principal')?.rub ?? 0;
  const reward = principalAgg.find((r) => r.type === 'receive_reward');
  const revenue = reward?.kgs ?? 0;
  const taxAccrued = reward?.tax ?? 0;
  const taxDue = Math.max(0, taxAccrued - taxPaidAgg.total);

  const payroll = employeeRows.reduce(
    (acc, e) => {
      const d = salaryMinor(e.grossMinor, e.isPensioner, e.deductionMinor, s.firmSfBps);
      return { gross: acc.gross + d.gross, net: acc.net + d.net, sfEmp: acc.sfEmp + d.sfEmp, ndfl: acc.ndfl + d.ndfl, sfFirm: acc.sfFirm + d.sfFirm };
    },
    { gross: 0, net: 0, sfEmp: 0, ndfl: 0, sfFirm: 0 },
  );
  const totalExpenses = payroll.gross + payroll.sfFirm + expenseAgg.total + taxAccrued;

  const summary: Summary = {
    receivable: toMajor(receivable),
    payableRub: toMajor(Math.max(0, collectedRub - sentRub)),
    revenueKgs: toMajor(revenue),
    taxAccrued: toMajor(taxAccrued),
    taxPaid: toMajor(taxPaidAgg.total),
    taxDue: toMajor(taxDue),
    payroll: {
      gross: toMajor(payroll.gross),
      net: toMajor(payroll.net),
      sfEmp: toMajor(payroll.sfEmp),
      ndfl: toMajor(payroll.ndfl),
      sfFirm: toMajor(payroll.sfFirm),
    },
    otherExpenses: toMajor(expenseAgg.total),
    totalExpenses: toMajor(totalExpenses),
    netProfit: toMajor(revenue - totalExpenses),
  };

  // Last 6 calendar months ending with the current month (company time zone).
  const [year, month] = today().split('-').map(Number);
  const cashflow: Cashflow = { labels: [], transit: [], revenue: [] };
  for (let back = 5; back >= 0; back--) {
    const d = new Date(Date.UTC(year, month - 1 - back, 1));
    const key = `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`;
    cashflow.labels.push(`${MONTHS_SHORT[d.getUTCMonth()]} ${d.getUTCFullYear()}`);
    const sumOf = (type: string) => toMajor(monthly.filter((r) => r.ym === key && r.type === type).reduce((a, r) => a + r.kgs, 0));
    cashflow.transit.push(sumOf('send_to_principal'));
    cashflow.revenue.push(sumOf('receive_reward'));
  }
  return { summary, cashflow };
}
