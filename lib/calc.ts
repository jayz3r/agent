import type { AccountType, PrincipalTx, StudentPayment } from './types';

// Only light helpers for previews and display. The authoritative calculations
// (salary, taxes, dashboard summary) are done on the server in integer minor units.

export const round2 = (n: number) => Math.round(n * 100) / 100;

/** Preview of the single tax on a reward received in som. */
export const agentTax = (kgs: number, ratePct: number) => round2((kgs * ratePct) / 100);

/** Ledger account for cash movements: 1110 bank, 1120 cash desk. */
export const accountCode = (type: AccountType) => (type === 'bank' ? '1110' : '1120');

export const paidByStudent = (payments: StudentPayment[], studentId: string) =>
  round2(payments.filter((p) => p.studentId === studentId).reduce((acc, p) => acc + p.kgs, 0));

export type StudentStatus = 'paid' | 'partial' | 'unpaid';

export function studentStatus(cost: number, paid: number): StudentStatus {
  if (paid >= cost - 0.005) return 'paid';
  return paid > 0 ? 'partial' : 'unpaid';
}

/** Month (YYYY-MM) of the latest principal transaction, or the current month. */
export function defaultReportPeriod(txs: PrincipalTx[]): string {
  const latest = txs.map((t) => t.date).sort().at(-1);
  if (latest) return latest.slice(0, 7);
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}
