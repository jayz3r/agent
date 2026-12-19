'use client';

import { usePreferences } from '@/components/Preferences';

import { useState } from 'react';
import { Plus } from 'lucide-react';
import { fmtDate, fmtInt } from '@/lib/format';
import { useStore } from '@/store/useStore';
import ExpenseModal from '../modals/ExpenseModal';
import { Btn, DataTable, EmptyRow, TabHeader } from '../ui/primitives';

export default function ExpensesTab() {
  const { t } = usePreferences();
  const expenses = useStore((s) => s.expenses);
  const [open, setOpen] = useState(false);

  return (
    <section className="space-y-4">
      <TabHeader title={t('Прочие расходы')} subtitle={t('Доставка документов и банковские комиссии')}>
        <Btn onClick={() => setOpen(true)}>
          <Plus size={16} />
          {t('Внести расход')}
        </Btn>
      </TabHeader>

      <DataTable
        columns={[
          { label: t('Дата') },
          { label: t('Категория') },
          { label: t('Описание') },
          { label: t('Сумма (KGS)') },
          { label: t('Счет МСФО') },
        ]}
      >
        {expenses.length === 0 && <EmptyRow cols={5} text={t('Расходов пока нет')} />}
        {expenses.map((e) => (
          <tr key={e.id} className="hover:bg-slate-50">
            <td className="p-3 font-mono text-slate-500">{fmtDate(e.date)}</td>
            <td className="p-3 font-semibold text-slate-800">{t(e.category)}</td>
            <td className="p-3 text-slate-600">{e.desc}</td>
            <td className="p-3 font-mono font-bold text-rose-600">{fmtInt(e.amount)} сом</td>
            <td className="p-3 font-mono text-purple-700">{t('Счет')} {e.accountCode}</td>
          </tr>
        ))}
      </DataTable>

      {open && <ExpenseModal onClose={() => setOpen(false)} />}
    </section>
  );
}
