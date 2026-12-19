'use client';

import { usePreferences } from '@/components/Preferences';

import { lazy, Suspense, useRef } from 'react';
import { useSearchParams } from 'next/navigation';
import { canSeeTab } from '@/lib/access';
import type { TabId } from '@/lib/types';
import { useActiveUser, usePerms } from '@/store/hooks';
import Sidebar from './Sidebar';
import Header from './Header';
import DashboardTab from './tabs/DashboardTab';

const tabs = {
  dashboard: DashboardTab,
  students: lazy(() => import('./tabs/StudentsTab')),
  principal: lazy(() => import('./tabs/PrincipalTab')),
  accounts: lazy(() => import('./tabs/AccountsTab')),
  payroll: lazy(() => import('./tabs/PayrollTab')),
  taxes: lazy(() => import('./tabs/TaxesTab')),
  expenses: lazy(() => import('./tabs/ExpensesTab')),
  ledger: lazy(() => import('./tabs/LedgerTab')),
  users: lazy(() => import('./tabs/UsersTab')),
  permissions: lazy(() => import('./tabs/PermissionsTab')),
  audit: lazy(() => import('./tabs/AuditTab')),
} satisfies Record<TabId, React.ComponentType>;

export default function Workspace() {
  const { t } = usePreferences();
  const requested = useSearchParams().get('tab') as TabId | null;
  const user = useActiveUser();
  const perms = usePerms();
  const tab = requested && Object.hasOwn(tabs, requested) && canSeeTab(requested, user.role, perms)
    ? requested : 'dashboard';
  const Tab = tabs[tab];
  const menu = useRef<HTMLDialogElement>(null);

  return (
    <div className="workspace">
      <a className="skip" href="#content">{t('К содержимому')}</a>
      <aside className="rail"><Sidebar tab={tab} /></aside>
      <dialog className="drawer" aria-label={t('Разделы')} ref={menu}
        onClick={e => { if (e.target === e.currentTarget) menu.current?.close(); }}>
        <Sidebar tab={tab} close={() => menu.current?.close()} />
      </dialog>
      <div className="work-area">
        <Header openMenu={() => menu.current?.showModal()} />
        <main key={tab} id="content" tabIndex={-1} className="custom-scroll">
          <Suspense fallback={<p role="status">{t('Загрузка…')}</p>}>
            <Tab />
          </Suspense>
        </main>
      </div>
    </div>
  );
}
