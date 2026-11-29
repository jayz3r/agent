import type { Permissions, Role } from './types';

export const ROLE_LABELS: Record<Role, string> = {
  admin: 'Администратор',
  director: 'Директор',
  accountant: 'Бухгалтер',
  manager: 'Менеджер',
};

export const EXPENSE_CATEGORIES = [
  { value: 'СДЭК Доставка документов в РФ', label: 'СДЭК Доставка договоров в Москву', code: '7230' },
  { value: 'Банковская комиссия', label: 'Банковская комиссия за валютный перевод', code: '7220' },
] as const;

export const DEFAULT_PERMISSIONS: Permissions = {
  admin: { students: true, principal: true, accounts: true, payroll: true, taxes: true, expenses: true, ledger: true, audit: true, userManage: true, deleteOp: true },
  director: { students: true, principal: true, accounts: true, payroll: true, taxes: true, expenses: true, ledger: true, audit: true, userManage: false, deleteOp: false },
  accountant: { students: true, principal: true, accounts: true, payroll: true, taxes: true, expenses: true, ledger: true, audit: false, userManage: false, deleteOp: false },
  manager: { students: true, principal: false, accounts: false, payroll: false, taxes: false, expenses: false, ledger: false, audit: false, userManage: false, deleteOp: false },
};
