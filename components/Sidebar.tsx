'use client';

import { usePreferences } from '@/components/Preferences';

import { useState } from 'react';
import {
  BookText, LayoutDashboard, History, GraduationCap, Handshake, IdCard, Landmark, KeyRound,
  LogOut, Wallet, Receipt, ShieldCheck, Users, X, type LucideIcon,
} from 'lucide-react';
import type { TabId } from '@/lib/types';
import { canSeeTab } from '@/lib/access';
import { ROLE_LABELS } from '@/lib/constants';
import { useStore } from '@/store/useStore';
import { useActiveUser, usePerms } from '@/store/hooks';
import PasswordModal from './modals/PasswordModal';
import Brand from './Brand';

const groups: { title: string; items: [TabId, string, LucideIcon][] }[] = [
  { title: 'Основное', items: [
    ['dashboard', 'Обзор', LayoutDashboard],
    ['students', 'Ученики', GraduationCap],
    ['principal', 'Принципал', Handshake],
  ] },
  { title: 'Финансы', items: [
    ['accounts', 'Банк и касса', Landmark],
    ['payroll', 'Зарплата', IdCard],
    ['taxes', 'Единый налог', Receipt],
    ['expenses', 'Расходы', Wallet],
    ['ledger', 'Проводки', BookText],
  ] },
  { title: 'Система', items: [
    ['users', 'Пользователи', Users],
    ['permissions', 'Права доступа', ShieldCheck],
    ['audit', 'Журнал аудита', History],
  ] },
];

export default function Sidebar({ tab, close }: { tab: TabId; close?: () => void }) {
  const { t } = usePreferences();
  const logout = useStore((s) => s.logout);
  const [passwordOpen, setPasswordOpen] = useState(false);
  const count = useStore((s) => s.students.length);
  const user = useActiveUser();
  const perms = usePerms();

  return (
    <div className="sidebar">
      <div className="sidebar-top">
        <Brand />
        {close && <button className="tool" aria-label={t('Закрыть меню')} onClick={close}><X size={20} /></button>}
      </div>
      <nav className="custom-scroll" aria-label={t('Разделы')}>
        {groups.map(({ title, items }) => {
          const allowed = items.filter(([id]) => canSeeTab(id, user.role, perms));
          return allowed.length ? (
            <div key={t(title)}>
              <p>{t(title)}</p>
              {allowed.map(([id, label, Icon]) => (
                <a key={id} href={id === 'dashboard' ? '/' : '/?tab=' + id}
                  aria-current={tab === id ? 'page' : undefined}
                  onClick={e => {
                    if (e.metaKey || e.ctrlKey || e.altKey || e.shiftKey || e.button !== 0) return;
                    e.preventDefault();
                    if (tab !== id) window.history.pushState(null, '', e.currentTarget.href);
                    close?.();
                  }}>
                  <Icon size={18} aria-hidden="true" /> {t(label)}
                  {id === 'students' && <span>{count}</span>}
                </a>
              ))}
            </div>
          ) : null;
        })}
      </nav>
      <div className="profile">
        <div className="flex gap-3 items-center">
          <span className="avatar">{user.name.charAt(0)}</span>
          <div className="min-w-0">
            <strong className="block truncate">{user.name}</strong>
            <small>{t(ROLE_LABELS[user.role])}</small>
          </div>
        </div>
        <div className="flex justify-between mt-2">
          <button onClick={() => setPasswordOpen(true)}><KeyRound size={15} />{t('Сменить пароль')}</button>
          <button onClick={() => { window.history.replaceState(null, '', '/'); void logout(); }}><LogOut size={15} />{t('Выйти')}</button>
        </div>
      </div>
      {passwordOpen && <PasswordModal onClose={() => setPasswordOpen(false)} />}
    </div>
  );
}
