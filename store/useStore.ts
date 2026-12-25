import { create } from 'zustand';
import { api, ApiError } from '@/lib/api';
import { DEFAULT_PERMISSIONS } from '@/lib/constants';
import { fmtInt, fmtRate } from '@/lib/format';
import { toast } from '@/lib/toast';
import type {
  AccountType,
  Currency,
  Permissions,
  PrincipalTxType,
  Allocation,
  Role,
  ServerState,
  User,
} from '@/lib/types';

type Status = 'loading' | 'anon' | 'ready' | 'error';

type DataSlice = Omit<ServerState, 'me'> & { me: User | null };

const emptyData: DataSlice = {
  me: null,
  config: {
    firmSfRate: 0,
    standardDeduction: 0,
    agentTaxRate: 0,
    agentName: '',
    agentShort: '',
    agentInn: '',
    principalName: '',
    contractNo: '',
  },
  currencyRate: 0,
  users: [],
  permissions: DEFAULT_PERMISSIONS,
  students: [],
  payments: [],
  accounts: [],
  principalTransactions: [],
  employees: [],
  expenses: [],
  ledger: [],
  taxPayments: [],
  auditTrail: [],
  summary: {
    receivable: 0,
    payableRub: 0,
    revenueKgs: 0,
    taxAccrued: 0,
    taxPaid: 0,
    taxDue: 0,
    payroll: { gross: 0, net: 0, sfEmp: 0, ndfl: 0, sfFirm: 0 },
    otherExpenses: 0,
    totalExpenses: 0,
    netProfit: 0,
  },
  cashflow: { labels: [], transit: [], revenue: [] },
};

interface UiState {
  status: Status;
  loadError: string;
  /** Month (YYYY-MM) of the printable agent report; '' = latest month with transactions */
  reportPeriod: string;
}

export interface Actions {
  load: () => Promise<void>;
  /** Resolves to an error message, or null on success. */
  login: (email: string, password: string) => Promise<string | null>;
  logout: () => Promise<void>;
  changePassword: (current: string, next: string) => Promise<boolean>;

  setReportPeriod: (period: string) => void;

  addStudent: (i: { name: string; phone: string; course: string; rubCost: number; initialPayKgs: number; accountId?: string }) => Promise<boolean>;
  recordPayment: (i: { studentId: string; kgs: number; accountId: string }) => Promise<boolean>;
  deleteStudent: (id: string) => Promise<boolean>;

  addEmployee: (i: { name: string; position: string; gross: number; isPensioner: boolean; deduction: number }) => Promise<boolean>;
  deleteEmployee: (id: string) => Promise<boolean>;
  calculatePayroll: () => Promise<boolean>;

  addAccount: (i: { name: string; type: AccountType; currency: Currency; balance: number }) => Promise<boolean>;
  addExpense: (i: { category: string; desc: string; amount: number; accountId: string }) => Promise<boolean>;

  transferPrincipal: (i: { kind: PrincipalTxType; rub: number; rate: number; accountId: string; desc: string; allocations?: Allocation[] }) => Promise<boolean>;
  allocatePrincipal: (transactionId: string, allocations: Allocation[]) => Promise<boolean>;
  payTaxes: (accountId: string) => Promise<boolean>;

  addUser: (i: { name: string; email: string; phone: string; role: Role; password: string }) => Promise<boolean>;
  deleteUser: (id: string) => Promise<boolean>;
  savePermissions: (p: Permissions) => Promise<boolean>;

  saveSettings: (i: { firmSfRate: number; standardDeduction: number; agentTaxRate: number; currencyRate: number }) => Promise<boolean>;
  refreshRate: () => Promise<boolean>;
}

export type Store = DataSlice & UiState & Actions;

const errorMessage = (e: unknown) => (e instanceof ApiError ? e.message : 'Нет связи с сервером');

export const useStore = create<Store>()((set, get) => {
  /** Runs a mutation, then reloads the server state (the server is the single source of truth). */
  const run = async (fn: () => Promise<unknown>, okMsg?: string): Promise<boolean> => {
    try {
      await fn();
      await get().load();
      if (okMsg) toast.success(okMsg);
      return true;
    } catch (e) {
      if (e instanceof ApiError && e.status === 401) {
        set({ ...emptyData, status: 'anon' });
        toast.error('Сессия истекла. Войдите снова');
      } else {
        toast.error(errorMessage(e));
        // conflicts usually mean our view was stale (balance or debt changed): refresh quietly
        if (e instanceof ApiError && [404, 409, 422].includes(e.status)) void get().load();
      }
      return false;
    }
  };

  return {
    ...emptyData,
    status: 'loading',
    loadError: '',
    reportPeriod: '',

    load: async () => {
      try {
        const data = await api<ServerState>('/state');
        set({ ...data, status: 'ready', loadError: '' });
      } catch (e) {
        if (e instanceof ApiError && e.status === 401) set({ ...emptyData, status: 'anon' });
        else if (get().status === 'ready') toast.error(errorMessage(e));
        else set({ status: 'error', loadError: errorMessage(e) });
      }
    },

    login: async (email, password) => {
      try {
        await api('/auth/login', { body: { email, password } });
        await get().load();
        return get().status === 'anon' ? 'Сессия не сохранилась. Проверьте, разрешены ли файлы cookie.' : null;
      } catch (e) {
        return errorMessage(e);
      }
    },

    logout: async () => {
      await api('/auth/logout', { method: 'POST', body: {} }).catch(() => undefined);
      set({ ...emptyData, status: 'anon', reportPeriod: '' });
    },

    changePassword: (current, next) => run(() => api('/auth/password', { method: 'PUT', body: { current, next } }), 'Пароль изменён'),

    setReportPeriod: (period) => set({ reportPeriod: period }),

    addStudent: (i) => run(() => api('/students', { body: i }), `Студент ${i.name.trim()} добавлен`),
    recordPayment: ({ studentId, kgs, accountId }) =>
      run(() => api(`/students/${studentId}/payments`, { body: { kgs, accountId } }), `Оплата ${fmtInt(kgs)} сом принята`),
    deleteStudent: (id) => run(() => api(`/students/${id}`, { method: 'DELETE' }), 'Студент удален Администратором'),

    addEmployee: (i) => run(() => api('/employees', { body: i }), `Сотрудник ${i.name.trim()} добавлен`),
    deleteEmployee: (id) => run(() => api(`/employees/${id}`, { method: 'DELETE' }), 'Сотрудник удален'),
    calculatePayroll: () => run(() => api('/payroll/calculate', { body: {} }), 'Зарплатная ведомость за текущий месяц рассчитана'),

    addAccount: (i) => run(() => api('/accounts', { body: i }), `Счет ${i.name.trim()} открыт`),
    addExpense: (i) => run(() => api('/expenses', { body: i }), `Расход ${fmtInt(i.amount)} сом списан`),

    allocatePrincipal: (transactionId, allocations) =>
      run(() => api('/principal', { method: 'PUT', body: { transactionId, allocations } }), 'Операция распределена'),
    transferPrincipal: (i) =>
      run(
        () => api('/principal', { body: i }),
        i.kind === 'send_to_principal' ? `Перечислено ${fmtInt(i.rub)} RUB Принципалу` : `Вознаграждение ${fmtInt(i.rub)} RUB получено`,
      ),
    payTaxes: (accountId) => run(() => api('/taxes/pay', { body: { accountId } }), 'Налог уплачен в бюджет ГНС КР'),

    addUser: (i) => run(() => api('/users', { body: i }), `Пользователь ${i.name.trim()} создан`),
    deleteUser: (id) => run(() => api(`/users/${id}`, { method: 'DELETE' }), 'Пользователь удален'),
    savePermissions: (p) => run(() => api('/permissions', { method: 'PUT', body: p }), 'Права ролей сохранены'),

    saveSettings: (i) => run(() => api('/settings', { method: 'PUT', body: i }), 'Настройки сохранены'),
    refreshRate: async () => {
      const ok = await run(() => api('/rate/refresh', { body: {} }));
      if (ok) toast.info(`Курс НБКР: ${fmtRate(get().currencyRate)}`);
      return ok;
    },
  };
});
