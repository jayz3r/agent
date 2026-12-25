import { sql } from 'drizzle-orm';
import {
  bigint,
  bigserial,
  boolean,
  check,
  date,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  primaryKey,
  text,
  timestamp,
  uuid,
} from 'drizzle-orm/pg-core';
import type { Permissions } from '@/lib/types';

export const roleEnum = pgEnum('role', ['admin', 'director', 'accountant', 'manager']);
export const accountTypeEnum = pgEnum('account_type', ['bank', 'cash']);
export const currencyEnum = pgEnum('currency', ['KGS', 'RUB']);
export const principalTxTypeEnum = pgEnum('principal_tx_type', ['send_to_principal', 'receive_reward']);

/** Money in minor units (x100). `number` is safe up to ~9e15. */
const money = (name: string) => bigint(name, { mode: 'number' });
/**
 * clock_timestamp() (not now()) so every row gets its own, strictly increasing time. now() is frozen
 * for the whole transaction, which made rows inserted together tie and list in unstable order.
 */
const createdAt = () => timestamp('created_at', { withTimezone: true }).default(sql`clock_timestamp()`).notNull();

export const users = pgTable('users', {
  id: uuid('id').primaryKey().defaultRandom(),
  name: text('name').notNull(),
  /** Always stored lower-cased. */
  email: text('email').notNull().unique(),
  phone: text('phone').notNull().default('—'),
  role: roleEnum('role').notNull(),
  passwordHash: text('password_hash').notNull(),
  createdAt: createdAt(),
});

/** Only a SHA-256 hash of the cookie token is stored, so a DB leak does not leak live sessions. */
export const sessions = pgTable(
  'sessions',
  {
    tokenHash: text('token_hash').primaryKey(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
    createdAt: createdAt(),
  },
  (t) => [index('sessions_user_idx').on(t.userId)],
);

/** Single-row table (id = 1): company parameters, NBKR rate and the role/permission matrix. */
export const settings = pgTable(
  'settings',
  {
    id: integer('id').primaryKey().default(1),
    /** Employer social fund, basis points (2.25% = 225) */
    firmSfBps: integer('firm_sf_bps').notNull(),
    standardDeductionMinor: money('standard_deduction_minor').notNull(),
    /** Single tax on agent reward, basis points (4% = 400) */
    agentTaxBps: integer('agent_tax_bps').notNull(),
    /** KGS per 1 RUB, x10000 */
    currencyRateE4: integer('currency_rate_e4').notNull(),
    agentName: text('agent_name').notNull(),
    agentShort: text('agent_short').notNull(),
    agentInn: text('agent_inn').notNull(),
    principalName: text('principal_name').notNull(),
    contractNo: text('contract_no').notNull(),
    permissions: jsonb('permissions').$type<Permissions>().notNull(),
  },
  (t) => [check('settings_singleton', sql`${t.id} = 1`)],
);

export const accounts = pgTable(
  'accounts',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    name: text('name').notNull(),
    type: accountTypeEnum('type').notNull(),
    currency: currencyEnum('currency').notNull(),
    balanceMinor: money('balance_minor').notNull().default(0),
    createdAt: createdAt(),
  },
  (t) => [check('accounts_balance_nonneg', sql`${t.balanceMinor} >= 0`)],
);

export const students = pgTable('students', {
  id: uuid('id').primaryKey().defaultRandom(),
  name: text('name').notNull(),
  phone: text('phone').notNull().default(''),
  course: text('course').notNull().default(''),
  rubCostMinor: money('rub_cost_minor').notNull(),
  /** Price in som, fixed at the NBKR rate on the day of the deal. */
  kgsCostMinor: money('kgs_cost_minor').notNull(),
  date: date('date', { mode: 'string' }).notNull(),
  createdAt: createdAt(),
});

export const studentPayments = pgTable(
  'student_payments',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    studentId: uuid('student_id')
      .notNull()
      .references(() => students.id),
    date: date('date', { mode: 'string' }).notNull(),
    kgsMinor: money('kgs_minor').notNull(),
    rubMinor: money('rub_minor').notNull(),
    rateE4: integer('rate_e4').notNull(),
    accountId: uuid('account_id')
      .notNull()
      .references(() => accounts.id),
    createdAt: createdAt(),
  },
  (t) => [index('student_payments_student_idx').on(t.studentId), check('student_payments_positive', sql`${t.kgsMinor} > 0`)],
);

export const principalTransactions = pgTable('principal_transactions', {
  id: uuid('id').primaryKey().defaultRandom(),
  date: date('date', { mode: 'string' }).notNull(),
  type: principalTxTypeEnum('type').notNull(),
  rubMinor: money('rub_minor').notNull(),
  rateE4: integer('rate_e4').notNull(),
  kgsMinor: money('kgs_minor').notNull(),
  /** Tax accrued at the moment the reward was received; immutable, so later rate changes do not rewrite history. */
  taxAccruedMinor: money('tax_accrued_minor').notNull().default(0),
  accountId: uuid('account_id')
    .notNull()
    .references(() => accounts.id),
  description: text('description').notNull(),
  createdAt: createdAt(),
});

export const principalAllocations = pgTable('principal_allocations', {
  transactionId: uuid('transaction_id').notNull().references(() => principalTransactions.id),
  studentId: uuid('student_id').notNull().references(() => students.id),
  rubMinor: money('rub_minor').notNull(),
}, (t) => [
  primaryKey({ columns: [t.transactionId, t.studentId] }),
  index('principal_allocations_student_idx').on(t.studentId),
  check('principal_allocations_positive', sql`${t.rubMinor} > 0`),
]);

export const employees = pgTable('employees', {
  id: uuid('id').primaryKey().defaultRandom(),
  name: text('name').notNull(),
  position: text('position').notNull().default(''),
  grossMinor: money('gross_minor').notNull(),
  isPensioner: boolean('is_pensioner').notNull().default(false),
  deductionMinor: money('deduction_minor').notNull(),
  createdAt: createdAt(),
});

export const expenses = pgTable('expenses', {
  id: uuid('id').primaryKey().defaultRandom(),
  date: date('date', { mode: 'string' }).notNull(),
  category: text('category').notNull(),
  description: text('description').notNull(),
  amountMinor: money('amount_minor').notNull(),
  accountCode: text('account_code').notNull(),
  accountId: uuid('account_id').references(() => accounts.id),
  createdAt: createdAt(),
});

/** Double-entry journal. Append-only: the API has no update or delete for it. */
export const ledgerEntries = pgTable(
  'ledger_entries',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    seq: bigserial('seq', { mode: 'number' }).notNull().unique(),
    date: date('date', { mode: 'string' }).notNull(),
    dt: text('dt').notNull(),
    kt: text('kt').notNull(),
    amountMinor: money('amount_minor').notNull(),
    description: text('description').notNull(),
    doc: text('doc').notNull(),
  },
  (t) => [check('ledger_amount_nonneg', sql`${t.amountMinor} >= 0`)],
);

export const taxPayments = pgTable('tax_payments', {
  id: uuid('id').primaryKey().defaultRandom(),
  date: date('date', { mode: 'string' }).notNull(),
  amountMinor: money('amount_minor').notNull(),
  accountId: uuid('account_id')
    .notNull()
    .references(() => accounts.id),
  createdAt: createdAt(),
});

export const auditLog = pgTable(
  'audit_log',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    ts: timestamp('ts', { withTimezone: true }).default(sql`clock_timestamp()`).notNull(),
    /** Kept as text copies too, so history survives deleting the user. */
    userId: uuid('user_id').references(() => users.id, { onDelete: 'set null' }),
    userName: text('user_name').notNull(),
    role: roleEnum('role').notNull(),
    action: text('action').notNull(),
    entity: text('entity').notNull(),
    details: text('details').notNull(),
  },
  (t) => [index('audit_ts_idx').on(t.ts)],
);
