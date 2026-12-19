'use client';

import { usePreferences } from '@/components/Preferences';

import { formatDateTime } from '@/lib/format';
import { useStore } from '@/store/useStore';
import { DataTable, EmptyRow, TabHeader } from '../ui/primitives';

export default function AuditTab() {
  const { t } = usePreferences();
  const trail = useStore((s) => s.auditTrail);

  return (
    <section className="space-y-4">
      <TabHeader title={t('Журнал аудита')} subtitle={t('История действий пользователей')} />
      <DataTable
        columns={[
          { label: t('Время') },
          { label: t('Пользователь') },
          { label: t('Роль') },
          { label: t('Действие') },
          { label: t('Объект') },
          { label: t('Детали') },
        ]}
      >
        {trail.length === 0 && <EmptyRow cols={6} text={t('Записей аудита пока нет')} />}
        {trail.map((a) => {
          const danger = a.action.includes('DELETE') || a.action.includes('REJECTED');
          return (
            <tr key={a.id} className="hover:bg-slate-50">
              <td className="p-3 font-mono text-slate-500 whitespace-nowrap">{formatDateTime(a.ts)}</td>
              <td className="p-3 font-bold text-slate-800">{a.user}</td>
              <td className="p-3 font-mono text-slate-500 text-xs">{a.role}</td>
              <td className="p-3">
                <span className={`px-1.5 py-0.5 rounded text-xs font-bold ${danger ? 'bg-rose-100 text-rose-700' : 'bg-emerald-100 text-emerald-700'}`}>
                  {a.action}
                </span>
              </td>
              <td className="p-3 font-medium text-slate-700">{a.entity}</td>
              <td className="p-3 text-slate-600">{a.details}</td>
            </tr>
          );
        })}
      </DataTable>
    </section>
  );
}
