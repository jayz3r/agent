import { expect, it } from 'vitest';
import { defaultReportPeriod, paidByStudent, paymentTotals } from '@/lib/calc';
import type { PrincipalTx, StudentPayment } from '@/lib/types';

const payment = (studentId: string, date: string, kgs: number): StudentPayment => ({
  studentId, kgs, date, id: studentId + date, rub: kgs, rate: 1, accountId: 'cash',
});

it('groups multiple student payments without floating point drift', () => {
  const payments = [payment('a', '2026-03-01', 0.1), payment('b', '2026-03-05', 80), payment('a', '2026-04-08', 0.2)];
  const totals = paymentTotals(payments);
  expect(totals.get('a')).toBe(0.3);
  expect(totals.get('b')).toBe(paidByStudent(payments, 'b'));
  expect(paymentTotals(payments, '2026-04')).toEqual(new Map([['a', 0.2]]));
  expect(paymentTotals([]).size).toBe(0);
});

it('finds the latest report month regardless of row order', () => {
  const txs = ['2025-12-31', '2026-03-19', '2026-01-01'].map(date => ({ date }) as PrincipalTx);
  expect(defaultReportPeriod(txs)).toBe('2026-03');
});
