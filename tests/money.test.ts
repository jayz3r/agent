import { describe, expect, it } from 'vitest';
import { kgsToRub, mulBps, pctToBps, rateToE4, rubToKgs, salaryMinor, toMajor, toMinor } from '@/server/money';

describe('minor units', () => {
  it('converts without floating point drift', () => {
    expect(toMinor(865.76)).toBe(86576);
    expect(toMinor(0.1 + 0.2)).toBe(30); // 0.30000000000000004 -> 30 tyiyn
    expect(toMajor(86576)).toBe(865.76);
  });

  it('turns percentages and rates into integers', () => {
    expect(pctToBps(2.25)).toBe(225);
    expect(pctToBps(4)).toBe(400);
    expect(rateToE4(1.0822)).toBe(10822);
  });

  it('converts RUB <-> KGS at an integer rate', () => {
    expect(rubToKgs(4_000_000, 10822)).toBe(4_328_800); // 40 000 RUB = 43 288 som
    expect(kgsToRub(4_328_800, 10822)).toBe(4_000_000);
    expect(kgsToRub(2_000_000, 10822)).toBe(1_848_087); // 20 000 som = 18 480.87 RUB
  });

  it('computes the 4% single tax from the original example', () => {
    expect(mulBps(2_164_400, 400)).toBe(86_576); // 865.76 som
  });
});

describe('Kyrgyz payroll', () => {
  it('regular employee: SF 10%, income tax on gross - SF - deduction', () => {
    const d = salaryMinor(3_500_000, false, 65_000, 225);
    expect(d.sfEmp).toBe(350_000);
    expect(d.ndfl).toBe(308_500); // 10% of 30 850
    expect(d.net).toBe(2_841_500);
    expect(d.sfFirm).toBe(78_750); // 787.50
  });

  it('pensioner: SF 8%', () => {
    const d = salaryMinor(2_800_000, true, 65_000, 225);
    expect(d.sfEmp).toBe(224_000);
    expect(d.ndfl).toBe(251_100);
    expect(d.net).toBe(2_324_900);
  });

  it('a zero deduction stays zero (the old `|| default` turned it into 650)', () => {
    expect(salaryMinor(1_000_000, false, 0, 225).deduction).toBe(0);
  });

  it('never taxes a negative base', () => {
    expect(salaryMinor(50_000, false, 65_000, 225).ndfl).toBe(0);
  });

  it('gross = net + employee SF + income tax', () => {
    const d = salaryMinor(3_333_333, false, 65_000, 225);
    expect(d.net + d.sfEmp + d.ndfl).toBe(d.gross);
  });
});
