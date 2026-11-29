'use client';

import { useEffect } from 'react';
import { canSeeTab } from '@/lib/access';
import { useStore } from '@/store/useStore';
import { useActiveUser, usePerms } from '@/store/hooks';
import AgentReport from './AgentReport';
import Header from './Header';
import LoginScreen from './LoginScreen';
import Sidebar from './Sidebar';
import AccountsTab from './tabs/AccountsTab';
import AuditTab from './tabs/AuditTab';
import DashboardTab from './tabs/DashboardTab';
import ExpensesTab from './tabs/ExpensesTab';
import LedgerTab from './tabs/LedgerTab';
import PayrollTab from './tabs/PayrollTab';
import PermissionsTab from './tabs/PermissionsTab';
import PrincipalTab from './tabs/PrincipalTab';
import StudentsTab from './tabs/StudentsTab';
import TaxesTab from './tabs/TaxesTab';
import UsersTab from './tabs/UsersTab';
import ToastContainer from './ui/ToastContainer';

export default function AppShell() {
  const status = useStore((s) => s.status);
  const loadError = useStore((s) => s.loadError);
  const load = useStore((s) => s.load);
  const activeTab = useStore((s) => s.activeTab);
  const user = useActiveUser();
  const perms = usePerms();

  useEffect(() => {
    void load();
  }, [load]);

  if (status === 'loading') {
    return <div className="h-screen flex items-center justify-center text-xs text-slate-400">Загрузка…</div>;
  }
  if (status === 'error') {
    return (
      <div className="h-screen flex flex-col items-center justify-center gap-3 text-xs text-slate-600">
        <p>Не удалось загрузить данные: {loadError}</p>
        <button onClick={() => void load()} className="px-3 py-1.5 rounded-lg bg-slate-800 text-white font-semibold">
          Повторить
        </button>
        <ToastContainer />
      </div>
    );
  }
  if (status === 'anon') {
    return (
      <>
        <LoginScreen />
        <ToastContainer />
      </>
    );
  }

  // If the active user's role loses access to the current tab, fall back to the dashboard.
  const tab = canSeeTab(activeTab, user.role, perms) ? activeTab : 'dashboard';

  return (
    <>
      <div className="flex h-screen overflow-hidden text-sm print:hidden">
        <Sidebar />
        <main className="flex-1 flex flex-col h-screen overflow-hidden bg-slate-50 min-w-0">
          <Header tab={tab} />
          <div className="flex-1 overflow-y-auto p-5 custom-scroll">
            {tab === 'dashboard' && <DashboardTab />}
            {tab === 'students' && <StudentsTab />}
            {tab === 'principal' && <PrincipalTab />}
            {tab === 'accounts' && <AccountsTab />}
            {tab === 'payroll' && <PayrollTab />}
            {tab === 'taxes' && <TaxesTab />}
            {tab === 'expenses' && <ExpensesTab />}
            {tab === 'ledger' && <LedgerTab />}
            {tab === 'users' && <UsersTab />}
            {tab === 'permissions' && <PermissionsTab />}
            {tab === 'audit' && <AuditTab />}
          </div>
        </main>
      </div>
      <AgentReport />
      <ToastContainer />
    </>
  );
}
