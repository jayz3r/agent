export type Role = 'admin' | 'director' | 'accountant' | 'manager';

export type PermKey =
  | 'students'
  | 'principal'
  | 'accounts'
  | 'payroll'
  | 'taxes'
  | 'expenses'
  | 'ledger'
  | 'audit'
  | 'userManage'
  | 'deleteOp';

export type RolePerms = Record<PermKey, boolean>;
export type Permissions = Record<Role, RolePerms>;

export type TabId =
  | 'dashboard'
  | 'students'
  | 'principal'
  | 'accounts'
  | 'payroll'
  | 'taxes'
  | 'expenses'
  | 'ledger'
  | 'users'
  | 'permissions'
  | 'audit';

export interface User {
  id: string;
  name: string;
  role: Role;
  email: string;
  phone: string;
}

export interface Student {
  id: string;
  name: string;
  phone: string;
  course: string;
  rubCost: number;
  /** Course price in som, fixed at the NBKR rate on the day of the deal. */
  kgsCost: number;
  date: string;
}

/** A payment from a student, in som. `rub` is the RUB equivalent at the rate of that day. */
export interface StudentPayment {
  id: string;
  studentId: string;
  date: string;
  kgs: number;
  rub: number;
  rate: number;
  accountId: string;
}

export type AccountType = 'bank' | 'cash';
export type Currency = 'KGS' | 'RUB';

export interface Account {
  id: string;
  name: string;
  type: AccountType;
  currency: Currency;
  balance: number;
}

export type PrincipalTxType = 'send_to_principal' | 'receive_reward';

export interface Allocation {
  studentId: string;
  rub: number;
}

export interface PrincipalTx {
  allocations: Allocation[];
  id: string;
  date: string;
  type: PrincipalTxType;
  rub: number;
  rate: number;
  kgs: number;
  accountId: string;
  desc: string;
  /** Single tax accrued when the reward was received (0 for transfers to the principal). */
  tax: number;
}

export interface SalaryDetails {
  gross: number;
  /** Employee social fund rate, % */
  sfEmpRate: number;
  sfEmp: number;
  deduction: number;
  ndfl: number;
  net: number;
  sfFirm: number;
}

export interface Employee {
  id: string;
  name: string;
  position: string;
  gross: number;
  isPensioner: boolean;
  deduction: number;
  /** Calculated on the server with the current settings. */
  details: SalaryDetails;
}

export interface Expense {
  id: string;
  date: string;
  category: string;
  desc: string;
  amount: number;
  accountCode: string;
  accountId?: string;
}

export interface LedgerEntry {
  id: string;
  date: string;
  dt: string;
  kt: string;
  amount: number;
  desc: string;
  doc: string;
}

export interface TaxPayment {
  id: string;
  date: string;
  amount: number;
  accountId: string;
}

export interface AuditEntry {
  id: string;
  /** ISO timestamp */
  ts: string;
  user: string;
  role: Role;
  action: string;
  entity: string;
  details: string;
}

export interface Config {
  /** Employer social fund rate, % */
  firmSfRate: number;
  /** Standard income tax deduction, som */
  standardDeduction: number;
  /** Single tax on agent reward, % */
  agentTaxRate: number;
  agentName: string;
  agentShort: string;
  agentInn: string;
  principalName: string;
  contractNo: string;
}

export interface Summary {
  receivable: number;
  payableRub: number;
  revenueKgs: number;
  taxAccrued: number;
  taxPaid: number;
  taxDue: number;
  payroll: { gross: number; net: number; sfEmp: number; ndfl: number; sfFirm: number };
  otherExpenses: number;
  totalExpenses: number;
  netProfit: number;
}

export interface Cashflow {
  labels: string[];
  transit: number[];
  revenue: number[];
}

/**
 * Response of GET /api/state. Amounts are in major units (som / rubles).
 * Collections the current role has no access to come back empty.
 */
export interface ServerState {
  me: User;
  config: Config;
  /** NBKR rate, KGS per 1 RUB */
  currencyRate: number;
  users: User[];
  permissions: Permissions;
  students: Student[];
  payments: StudentPayment[];
  accounts: Account[];
  principalTransactions: PrincipalTx[];
  employees: Employee[];
  expenses: Expense[];
  ledger: LedgerEntry[];
  taxPayments: TaxPayment[];
  auditTrail: AuditEntry[];
  summary: Summary;
  cashflow: Cashflow;
}
