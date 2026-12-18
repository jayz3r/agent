import type { AccountType, PrincipalTx, StudentPayment } from './types';

// Only light helpers for previews and display. The authoritative calculations
// (salary, taxes, dashboard summary) are done on the server in integer minor units.

export const round2 = (n: number) => Math.round(n * 100) / 100;

/** Preview of the single tax on a reward received in som. */
export const agentTax = (kgs: number, ratePct: number) => round2((kgs * ratePct) / 100);

/** Ledger account for cash movements: 1110 bank, 1120 cash desk. */
export const accountCode = (type: AccountType) => (type === 'bank' ? '1110' : '1120');

/** Index once for list views and monthly reports. Keep the same rounding as paidByStudent. */
export function paymentTotals(payments: StudentPayment[], period = '') {
  const sums = new Map<string, number>();
  for (const p of payments) {
    if (!p.date.startsWith(period)) continue;
    sums.set(p.studentId, (sums.get(p.studentId) ?? 0) + p.kgs);
  }
  for (const [id, total] of sums) sums.set(id, round2(total));
  return sums;
}

export const paidByStudent = (payments: StudentPayment[], studentId: string) =>
  round2(payments.filter((p) => p.studentId === studentId).reduce((acc, p) => acc + p.kgs, 0));

export type StudentStatus = 'paid' | 'partial' | 'unpaid';

export function studentStatus(cost: number, paid: number): StudentStatus {
  if (paid >= cost - 0.005) return 'paid';
  return paid > 0 ? 'partial' : 'unpaid';
}

/** Month (YYYY-MM) of the latest principal transaction, or the current month. */
export function defaultReportPeriod(txs: PrincipalTx[]): string {
  const latest = txs.reduce((max, t) => t.date > max ? t.date : max, '');
  if (latest) return latest.slice(0, 7);
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}
