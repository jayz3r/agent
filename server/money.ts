/**
 * All amounts are stored as integers in minor units (tyiyn / kopeks, x100).
 * Rates are stored as integers too: percentages in basis points (4% = 400),
 * exchange rates x10000 (1.0822 = 10822). No floating point in the database.
 */

/** Hard cap for any single amount (major units); keeps rate math below 2^53. */
export const MAX_MAJOR = 100_000_000;

export const EMPLOYEE_SF_BPS = 1000; // 10%
export const PENSIONER_SF_BPS = 800; // 8%
export const NDFL_BPS = 1000; // 10%

export const toMinor = (major: number) => Math.round(major * 100);
export const toMajor = (minor: number) => minor / 100;
export const pctToBps = (pct: number) => Math.round(pct * 100);
export const bpsToPct = (bps: number) => bps / 100;
export const rateToE4 = (rate: number) => Math.round(rate * 10000);
export const rateFromE4 = (e4: number) => e4 / 10000;

/** amount * bps / 10000, rounded to the nearest minor unit. */
export const mulBps = (amount: number, bps: number) => Math.round((amount * bps) / 10000);

/** RUB (minor) -> KGS (minor) at a rate x10000. */
export const rubToKgs = (rubMinor: number, rateE4: number) => Math.round((rubMinor * rateE4) / 10000);
/** KGS (minor) -> RUB (minor) at a rate x10000. */
export const kgsToRub = (kgsMinor: number, rateE4: number) => Math.round((kgsMinor * 10000) / rateE4);

export interface SalaryMinor {
  gross: number;
  sfEmpBps: number;
  sfEmp: number;
  deduction: number;
  ndfl: number;
  net: number;
  sfFirm: number;
}

/** Kyrgyz payroll: employee SF 10% (8% pensioners), 10% income tax after SF and deduction, employer SF. */
export function salaryMinor(
  grossMinor: number,
  isPensioner: boolean,
  deductionMinor: number,
  firmSfBps: number,
): SalaryMinor {
  const sfEmpBps = isPensioner ? PENSIONER_SF_BPS : EMPLOYEE_SF_BPS;
  const sfEmp = mulBps(grossMinor, sfEmpBps);
  const taxableBase = Math.max(0, grossMinor - sfEmp - deductionMinor);
  const ndfl = mulBps(taxableBase, NDFL_BPS);
  return {
    gross: grossMinor,
    sfEmpBps,
    sfEmp,
    deduction: deductionMinor,
    ndfl,
    net: grossMinor - sfEmp - ndfl,
    sfFirm: mulBps(grossMinor, firmSfBps),
  };
}
