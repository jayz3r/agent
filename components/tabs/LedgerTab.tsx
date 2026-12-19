'use client';

import { usePreferences } from '@/components/Preferences';

import { fmtDate, fmt } from '@/lib/format';
import { useStore } from '@/store/useStore';
import { DataTable, EmptyRow, TabHeader } from '../ui/primitives';

export default function LedgerTab() {
  const { t } = usePreferences();
  const ledger = useStore((s) => s.ledger);

  return (
    <section className="space-y-4">
      <TabHeader title={t('Журнал проводок (МСФО КР)')} subtitle={t('Счета: 1210, 1110, 1120, 3110, 3120, 3130, 3510, 6110, 7110, 7210, 7220, 7230')} />
      <DataTable
        mono
        columns={[
          { label: t('Дата') },
          { label: 'Дт' },
          { label: 'Кт' },
          { label: t('Сумма (KGS)') },
          { label: t('Хозяйственная операция'), className: 'font-sans' },
          { label: t('Основание'), className: 'font-sans' },
        ]}
      >
        {ledger.length === 0 && <EmptyRow cols={6} text={t('Проводок пока нет')} />}
        {ledger.map((l) => (
          <tr key={l.id} className="hover:bg-slate-50">
            <td className="p-3 text-slate-500">{fmtDate(l.date)}</td>
            <td className="p-3 font-bold text-emerald-700">{l.dt}</td>
            <td className="p-3 font-bold text-blue-700">{l.kt}</td>
            <td className="p-3 font-bold text-slate-900">{fmt(l.amount)} сом</td>
            <td className="p-3 font-sans text-slate-700">{l.desc}</td>
            <td className="p-3 font-sans text-slate-500 text-xs">{l.doc}</td>
          </tr>
        ))}
      </DataTable>
    </section>
  );
}
