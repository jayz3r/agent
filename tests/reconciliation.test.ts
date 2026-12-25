import { describe, expect, it } from 'vitest';
import { reconcile } from '@/lib/reconciliation';
import type { Allocation, PrincipalTx, Student, StudentPayment } from '@/lib/types';
import { allocationSchema } from '@/server/schemas';

const students: Student[] = ['a', 'b'].map(id => ({
  id, name: id, phone: '', date: '2026-01-01', course: '', rubCost: 500, kgsCost: 600,
}));
const pay = (date: string, rub: number): StudentPayment => ({
  studentId: 'a', id: date, date, kgs: rub * 2, rub, rate: 2, accountId: '',
});
const op = (date: string, rub: number, allocations: Allocation[], reward = false): PrincipalTx => ({
  id: date, date, rub, kgs: rub, rate: 1, accountId: '', desc: '', tax: 0,
  type: reward ? 'receive_reward' : 'send_to_principal', allocations,
});
const part = (rub: number, studentId = 'a') => ({ studentId, rub });

describe('Акт сверки', () => {
  it('учитывает обе границы, входящие суммы и только фактически полученное вознаграждение', () => {
    const payments = [pay('2026-01-31', 100), pay('2026-02-01', 0.1), pay('2026-02-28', 0.2), pay('2026-03-01', 50)];
    const txs = [
      op('2026-01-31', 25, [part(25)]), op('2026-01-31', 8, [part(8)], true),
      op('2026-02-01', 50, [part(50)]), op('2026-02-28', 15, [part(11), part(4, 'b')], true),
      op('2026-03-01', 5, [part(5)]),
    ];
    const { total, rows } = reconcile(students, payments, txs, '2026-02-01', '2026-02-28');
    expect(total).toEqual({ cost: 100000, opening: 7500, paid: 30, sent: 5000, reward: 1500, closing: 2530 });
    expect(rows[0]).toMatchObject({ debtKgs: 39940, reward: 1100 });
    expect(rows[0].movements).toHaveLength(4);
    expect(rows[1]).toMatchObject({ paid: 0, sent: 0, reward: 400 });
  });

  it('не приписывает старую общую сумму студенту и учитывает её в итоге один раз', () => {
    const day = '2026-02-01';
    const result = reconcile(students, [pay('2026-01-01', 80)], [
      op('2026-01-30', 20, []), op(day, 30, []), op(day, 17, [], true),
    ], day, day);
    expect(result.rows[0].closing).toBe(8000);
    expect(result.unknown.closing).toBe(-5000);
    expect(result.total).toMatchObject({ opening: 6000, closing: 3000, reward: 1700 });
    expect(result.pending).toHaveLength(3);
  });

  it('показывает только операции за выбранный день и переносит долг', () => {
    const day = '2026-02-02';
    const result = reconcile(students, [pay('2026-01-01', 100)], [op(day, 100, [part(100)])], day, day);
    expect(result.rows).toHaveLength(1);
    expect(result.total).toMatchObject({ opening: 10000, paid: 0, sent: 10000, closing: 0 });
    expect(result.rows[0].movements).toHaveLength(1);
  });

  it('отклоняет повторы, нулевые суммы и доли копейки', () => {
    const id = 'aff7b5b6-6045-48a9-bd99-f6db166b56ab';
    const valid = (...allocations: Allocation[]) => allocationSchema.safeParse({ transactionId: id, allocations }).success;
    expect(valid(part(18_480.87, id))).toBe(true);
    expect(valid(part(1, id), part(2, id.toUpperCase()))).toBe(false);
    expect(valid(part(0, id))).toBe(false);
    expect(valid(part(1.001, id))).toBe(false);
  });
});
