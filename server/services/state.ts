import { asc, desc } from 'drizzle-orm';
import type { ServerState } from '@/lib/types';
import type { Auth } from '../auth/guard';
import {
  accounts,
  auditLog,
  employees,
  expenses,
  getDb,
  ledgerEntries,
  principalTransactions,
  principalAllocations,
  studentPayments,
  students,
  taxPayments,
  users,
} from '../db';
import { getSettings } from '../db/queries';
import { bpsToPct, rateFromE4, salaryMinor, toMajor } from '../money';
import { loadSummary } from './summary';

const none = <T>() => Promise.resolve<T[]>([]);

/**
 * Everything the signed-in user's role may see, in major units.
 * Collections outside the role's permissions are returned empty, so hiding a tab in
 * the UI is not the only thing keeping the data away from the browser.
 */
export async function buildState(auth: Auth): Promise<ServerState> {
  const db = getDb();
  const p = auth.perms;
  const s = await getSettings(db);

  // Anyone who can post a cash operation has to pick an account.
  const needsAccounts = p.accounts || p.students || p.principal || p.expenses || p.taxes;

  const [userRows, studentRows, paymentRows, accountRows, principalRows, employeeRows, expenseRows, ledgerRows, taxRows, auditRows, totals, splits] =
    await Promise.all([
      db.select().from(users).orderBy(asc(users.createdAt)),
      p.students ? db.select().from(students).orderBy(desc(students.date), desc(students.createdAt)) : none<typeof students.$inferSelect>(),
      p.students ? db.select().from(studentPayments).orderBy(asc(studentPayments.createdAt)) : none<typeof studentPayments.$inferSelect>(),
      needsAccounts ? db.select().from(accounts).orderBy(asc(accounts.createdAt)) : none<typeof accounts.$inferSelect>(),
      p.principal ? db.select().from(principalTransactions).orderBy(desc(principalTransactions.date), desc(principalTransactions.createdAt)) : none<typeof principalTransactions.$inferSelect>(),
      p.payroll ? db.select().from(employees).orderBy(desc(employees.createdAt)) : none<typeof employees.$inferSelect>(),
      p.expenses ? db.select().from(expenses).orderBy(desc(expenses.date), desc(expenses.createdAt)) : none<typeof expenses.$inferSelect>(),
      // newest 1000 entries, shown oldest-first like a journal
      p.ledger ? db.select().from(ledgerEntries).orderBy(desc(ledgerEntries.seq)).limit(1000) : none<typeof ledgerEntries.$inferSelect>(),
      p.taxes ? db.select().from(taxPayments).orderBy(asc(taxPayments.createdAt)) : none<typeof taxPayments.$inferSelect>(),
      p.audit ? db.select().from(auditLog).orderBy(desc(auditLog.ts)).limit(500) : none<typeof auditLog.$inferSelect>(),
      loadSummary(db, s),
      p.principal && p.students ? db.select().from(principalAllocations) : none<typeof principalAllocations.$inferSelect>(),
    ]);

  const byTransaction = new Map<string, ServerState['principalTransactions'][number]['allocations']>();
  for (const split of splits) {
    const rows = byTransaction.get(split.transactionId) ?? [];
    rows.push({ studentId: split.studentId, rub: toMajor(split.rubMinor) });
    byTransaction.set(split.transactionId, rows);
  }

  return {
    me: auth.user,
    config: {
      firmSfRate: bpsToPct(s.firmSfBps),
      standardDeduction: toMajor(s.standardDeductionMinor),
      agentTaxRate: bpsToPct(s.agentTaxBps),
      agentName: s.agentName,
      agentShort: s.agentShort,
      agentInn: s.agentInn,
      principalName: s.principalName,
      contractNo: s.contractNo,
    },
    currencyRate: rateFromE4(s.currencyRateE4),
    permissions: s.permissions,
    users: userRows.map((u) => ({ id: u.id, name: u.name, role: u.role, email: u.email, phone: u.phone })),
    students: studentRows.map((r) => ({
      id: r.id,
      name: r.name,
      phone: r.phone,
      course: r.course,
      rubCost: toMajor(r.rubCostMinor),
      kgsCost: toMajor(r.kgsCostMinor),
      date: r.date,
    })),
    payments: paymentRows.map((r) => ({
      id: r.id,
      studentId: r.studentId,
      date: r.date,
      kgs: toMajor(r.kgsMinor),
      rub: toMajor(r.rubMinor),
      rate: rateFromE4(r.rateE4),
      accountId: r.accountId,
    })),
    accounts: accountRows.map((r) => ({ id: r.id, name: r.name, type: r.type, currency: r.currency, balance: toMajor(r.balanceMinor) })),
    principalTransactions: principalRows.map((r) => ({
      allocations: byTransaction.get(r.id) ?? [],
      id: r.id,
      date: r.date,
      type: r.type,
      rub: toMajor(r.rubMinor),
      rate: rateFromE4(r.rateE4),
      kgs: toMajor(r.kgsMinor),
      accountId: r.accountId,
      desc: r.description,
      tax: toMajor(r.taxAccruedMinor),
    })),
    employees: employeeRows.map((r) => {
      const d = salaryMinor(r.grossMinor, r.isPensioner, r.deductionMinor, s.firmSfBps);
      return {
        id: r.id,
        name: r.name,
        position: r.position,
        gross: toMajor(r.grossMinor),
        isPensioner: r.isPensioner,
        deduction: toMajor(r.deductionMinor),
        details: {
          gross: toMajor(d.gross),
          sfEmpRate: bpsToPct(d.sfEmpBps),
          sfEmp: toMajor(d.sfEmp),
          deduction: toMajor(d.deduction),
          ndfl: toMajor(d.ndfl),
          net: toMajor(d.net),
          sfFirm: toMajor(d.sfFirm),
        },
      };
    }),
    expenses: expenseRows.map((r) => ({
      id: r.id,
      date: r.date,
      category: r.category,
      desc: r.description,
      amount: toMajor(r.amountMinor),
      accountCode: r.accountCode,
      accountId: r.accountId ?? undefined,
    })),
    ledger: ledgerRows
      .map((r) => ({ id: r.id, date: r.date, dt: r.dt, kt: r.kt, amount: toMajor(r.amountMinor), desc: r.description, doc: r.doc }))
      .reverse(),
    taxPayments: taxRows.map((r) => ({ id: r.id, date: r.date, amount: toMajor(r.amountMinor), accountId: r.accountId })),
    auditTrail: auditRows.map((r) => ({
      id: r.id,
      ts: r.ts.toISOString(),
      user: r.userName,
      role: r.role,
      action: r.action,
      entity: r.entity,
      details: r.details,
    })),
    summary: totals.summary,
    cashflow: totals.cashflow,
  };
}
