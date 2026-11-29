'use client';

import { useState, type ComponentType } from 'react';
import {
  BookText,
  ChartPie,
  ClockArrowLeft,
  GraduationCap,
  Handshake,
  IdCard,
  Landmark,
  KeyRound,
  LogOut,
  Package,
  Receipt,
  Scale,
  ShieldCheck,
  Users,
} from 'lucide-react';
import type { TabId } from '@/lib/types';
import { canSeeTab } from '@/lib/access';
import { ROLE_LABELS } from '@/lib/constants';
import { useStore } from '@/store/useStore';
import { useActiveUser, usePerms } from '@/store/hooks';
import PasswordModal from './modals/PasswordModal';

interface NavItem {
  id: TabId;
  label: string;
  icon: ComponentType<{ size?: number; className?: string }>;
  iconCls?: string;
  labelCls?: string;
  badge?: number;
}

export default function Sidebar() {
  const activeTab = useStore((s) => s.activeTab);
  const setActiveTab = useStore((s) => s.setActiveTab);
  const logout = useStore((s) => s.logout);
  const [passwordOpen, setPasswordOpen] = useState(false);
  const studentCount = useStore((s) => s.students.length);
  const taxRate = useStore((s) => s.config.agentTaxRate);
  const user = useActiveUser();
  const perms = usePerms();

  const main: NavItem[] = [
    { id: 'dashboard', label: 'Дашборд и Аналитика', icon: ChartPie },
    { id: 'students', label: 'Ученики (1210)', icon: GraduationCap, badge: studentCount },
    { id: 'principal', label: 'Принципал (50/50)', icon: Handshake },
    { id: 'accounts', label: 'Банк и Касса', icon: Landmark },
    { id: 'payroll', label: 'ФОТ и Зарплата КР', icon: IdCard },
    { id: 'taxes', label: `Единый налог ${taxRate}%`, icon: Receipt },
    { id: 'expenses', label: 'Прочие расходы', icon: Package },
    { id: 'ledger', label: 'Проводки МСФО', icon: BookText },
  ];
  const admin: NavItem[] = [
    { id: 'users', label: 'Пользователи', icon: Users },
    { id: 'permissions', label: 'Доступ (RBAC)', icon: ShieldCheck, iconCls: 'text-amber-400', labelCls: 'text-amber-300' },
    { id: 'audit', label: 'Журнал аудита', icon: ClockArrowLeft, iconCls: 'text-emerald-400', labelCls: 'text-emerald-300' },
  ];

  const renderItem = (item: NavItem) => {
    if (!canSeeTab(item.id, user.role, perms)) return null;
    const Icon = item.icon;
    const active = activeTab === item.id;
    return (
      <button
        key={item.id}
        onClick={() => setActiveTab(item.id)}
        aria-current={active ? 'page' : undefined}
        className={`w-full flex items-center gap-2 px-3 py-2 rounded-lg hover:bg-slate-800 hover:text-white transition ${
          active ? 'bg-slate-800 text-white' : 'text-slate-300'
        }`}
      >
        <Icon size={14} className={item.iconCls ?? 'text-slate-400'} />
        <span className={item.labelCls}>{item.label}</span>
        {item.badge !== undefined && (
          <span className="ml-auto bg-slate-800 text-slate-300 text-[10px] px-1.5 py-0.5 rounded-full font-semibold">
            {item.badge}
          </span>
        )}
      </button>
    );
  };

  return (
    <>
    <aside className="w-60 bg-slate-900 text-slate-300 flex flex-col justify-between border-r border-slate-800 shrink-0 z-20">
      <div>
        <div className="p-4 border-b border-slate-800 flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-emerald-600 flex items-center justify-center text-white shadow">
            <Scale size={16} />
          </div>
          <div>
            <h1 className="text-white font-bold text-sm leading-tight">Агент-Учет ERP</h1>
            <span className="text-[9px] text-emerald-400 font-semibold uppercase tracking-wider">МСФО КР • Кассовый</span>
          </div>
        </div>
        <nav className="p-2 space-y-0.5 text-xs font-medium">
          {main.map(renderItem)}
          <div className="pt-2 border-t border-slate-800 my-1" />
          {admin.map(renderItem)}
        </nav>
      </div>

      <div className="p-3 bg-slate-950/70 border-t border-slate-800 m-2 rounded-xl text-xs">
        <div className="flex items-center gap-2.5 mb-2">
          <div className="w-7 h-7 rounded-full bg-emerald-700 flex items-center justify-center font-bold text-white text-[11px]">
            {user.name.charAt(0)}
          </div>
          <div className="overflow-hidden">
            <div className="font-semibold text-white truncate text-[11px]">{user.name}</div>
            <div className="text-[9px] text-emerald-400 font-mono">{ROLE_LABELS[user.role]}</div>
          </div>
        </div>
        <div className="flex items-center justify-between text-[10px] pt-1.5 border-t border-slate-800">
          <button
            onClick={() => setPasswordOpen(true)}
            className="flex items-center gap-1 text-slate-400 hover:text-slate-200"
          >
            <KeyRound size={11} />
            Сменить пароль
          </button>
          <button onClick={() => void logout()} className="flex items-center gap-1 text-slate-400 hover:text-rose-300">
            <LogOut size={11} />
            Выйти
          </button>
        </div>
      </div>
    </aside>
    {passwordOpen && <PasswordModal onClose={() => setPasswordOpen(false)} />}
    </>
  );
}
