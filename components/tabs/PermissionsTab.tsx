'use client';

import { usePreferences } from '@/components/Preferences';

import { useState } from 'react';
import { Save } from 'lucide-react';
import type { PermKey, Permissions, Role } from '@/lib/types';
import { useStore } from '@/store/useStore';
import { Btn, DataTable, TabHeader } from '../ui/primitives';

const ROLES: { role: Role; label: string }[] = [
  { role: 'admin', label: 'Администратор' },
  { role: 'director', label: 'Директор' },
  { role: 'accountant', label: 'Бухгалтер' },
  { role: 'manager', label: 'Менеджер' },
];

const ROWS: { key: PermKey; label: string; adminOnly?: boolean }[] = [
  { key: 'students', label: 'Ученики (дебиторка)' },
  { key: 'principal', label: 'Принципал 50/50' },
  { key: 'accounts', label: 'Банк и Касса' },
  { key: 'payroll', label: 'ФОТ и Зарплата' },
  { key: 'taxes', label: 'Налоги' },
  { key: 'expenses', label: 'Прочие расходы' },
  { key: 'ledger', label: 'Проводки МСФО' },
  { key: 'audit', label: 'Журнал аудита' },
  { key: 'userManage', label: 'Создание пользователей', adminOnly: true },
  { key: 'deleteOp', label: 'Удаление записей', adminOnly: true },
];

export default function PermissionsTab() {
  const { t } = usePreferences();
  const permissions = useStore((s) => s.permissions);
  const savePermissions = useStore((s) => s.savePermissions);
  const [draft, setDraft] = useState<Permissions>(() => structuredClone(permissions));

  const toggle = (role: Role, key: PermKey) =>
    setDraft((d) => ({ ...d, [role]: { ...d[role], [key]: !d[role][key] } }));

  return (
    <section className="space-y-4">
      <TabHeader title={t('Права доступа')} subtitle={t('Только администратор может удалять записи и создавать пользователей.')}>
        <Btn tone="amber" onClick={() => savePermissions(draft)}>
          <Save size={16} />
          {t('Сохранить права')}
        </Btn>
      </TabHeader>

      <DataTable
        columns={[
          { label: t('Модуль / Функция') },
          ...ROLES.map((r) => ({ label: t(r.label), className: 'text-center' })),
        ]}
      >
        {ROWS.map((row) => (
          <tr key={row.key} className="hover:bg-slate-50">
            <td className="p-3 font-medium text-slate-700">{t(row.label)}</td>
            {ROLES.map(({ role, label }) => {
              const locked = role === 'admin' || row.adminOnly;
              return (
                <td key={role} className="p-3 text-center">
                  <input
                    type="checkbox"
                    name={role + "-" + row.key}
                    checked={draft[role][row.key]}
                    disabled={locked}
                    onChange={() => toggle(role, row.key)}
                    aria-label={`${t(row.label)}: ${t(label)}`}
                    className="accent-emerald-600 w-4 h-4 disabled:opacity-60"
                  />
                </td>
              );
            })}
          </tr>
        ))}
      </DataTable>
    </section>
  );
}
