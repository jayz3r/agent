import { z } from 'zod';
import { EXPENSE_CATEGORIES } from '@/lib/constants';
import { MAX_MAJOR } from './money';

const amount = z.number().finite().max(MAX_MAJOR);
const positive = amount.positive('Сумма должна быть больше нуля');
const str = (max: number) => z.string().trim().max(max);
const password = z.string().min(8, 'Пароль: минимум 8 символов').max(200);

const email = z
  .string()
  .trim()
  .toLowerCase()
  .refine((v) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v), 'Некорректный email');

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().min(1, 'Введите email'),
  password: z.string().min(1, 'Введите пароль').max(200),
});

export const changePasswordSchema = z.object({
  current: z.string().min(1, 'Введите текущий пароль').max(200),
  next: password,
});

export const newStudentSchema = z.object({
  name: str(200).min(1, 'Укажите ФИО'),
  phone: str(50).default(''),
  course: str(200).default(''),
  rubCost: positive,
  initialPayKgs: amount.min(0).default(0),
  accountId: z.uuid().optional(),
});

export const paymentSchema = z.object({
  kgs: positive,
  accountId: z.uuid('Выберите счёт'),
});

export const newEmployeeSchema = z.object({
  name: str(200).min(1, 'Укажите ФИО'),
  position: str(200).default(''),
  gross: positive,
  isPensioner: z.boolean().default(false),
  deduction: amount.min(0, 'Вычет не может быть отрицательным'),
});

export const newAccountSchema = z.object({
  name: str(200).min(1, 'Укажите название счета'),
  type: z.enum(['bank', 'cash']),
  currency: z.enum(['KGS', 'RUB']),
  balance: amount.min(0, 'Начальный остаток не может быть отрицательным').default(0),
});

export const newExpenseSchema = z.object({
  category: z.enum(EXPENSE_CATEGORIES.map((c) => c.value) as [string, ...string[]]),
  desc: str(500).min(1, 'Укажите описание'),
  amount: positive,
  accountId: z.uuid('Выберите счёт'),
});

const rubAmount = positive.multipleOf(0.01, 'Укажите сумму с точностью до копейки');
const allocations = z.array(z.object({
  studentId: z.uuid('Выберите студента').transform(id => id.toLowerCase()),
  rub: rubAmount,
})).min(1, 'Выберите студента').max(1000).refine(
  rows => new Set(rows.map(r => r.studentId)).size === rows.length,
  'Студенты не должны повторяться',
);

export const allocationSchema = z.object({ transactionId: z.uuid(), allocations });

export const transferSchema = z.object({
  kind: z.enum(['send_to_principal', 'receive_reward']),
  rub: rubAmount,
  allocations: allocations.optional(),
  rate: z.number().finite().positive('Укажите курс').max(1000),
  accountId: z.uuid('Выберите счёт'),
  desc: str(500).default(''),
});

export const payTaxSchema = z.object({ accountId: z.uuid('Выберите счёт') });

export const newUserSchema = z.object({
  name: str(200).min(1, 'Укажите ФИО'),
  email,
  phone: str(50).default(''),
  role: z.enum(['director', 'accountant', 'manager']),
  password,
});

const rolePerms = z.object({
  students: z.boolean(),
  principal: z.boolean(),
  accounts: z.boolean(),
  payroll: z.boolean(),
  taxes: z.boolean(),
  expenses: z.boolean(),
  ledger: z.boolean(),
  audit: z.boolean(),
  userManage: z.boolean(),
  deleteOp: z.boolean(),
});

export const permissionsSchema = z.object({
  admin: rolePerms,
  director: rolePerms,
  accountant: rolePerms,
  manager: rolePerms,
});

export const settingsSchema = z.object({
  firmSfRate: z.number().finite().min(0).max(100),
  standardDeduction: amount.min(0),
  agentTaxRate: z.number().finite().min(0).max(100),
  currencyRate: z.number().finite().positive('Курс должен быть больше нуля').max(1000),
});
