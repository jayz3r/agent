'use client';

import { useState } from 'react';
import { Plus } from 'lucide-react';
import { fmtDate, fmtInt } from '@/lib/format';
import { useStore } from '@/store/useStore';
import ExpenseModal from '../modals/ExpenseModal';
import { Btn, DataTable, EmptyRow, TabHeader } from '../ui/primitives';

export default function ExpensesTab() {
  const expenses = useStore((s) => s.expenses);
  const [open, setOpen] = useState(false);

  return (
    <section className="space-y-4">
      <TabHeader title="Прочие расходы" subtitle="Доставка документов и банковские комиссии">
        <Btn onClick={() => setOpen(true)}>
          <Plus size={16} />
          Внести расход
        </Btn>
      </TabHeader>

      <DataTable
        columns={[
          { label: 'Дата' },
          { label: 'Категория' },
          { label: 'Описание' },
          { label: 'Сумма (KGS)' },
          { label: 'Счет МСФО' },
        ]}
      >
        {expenses.length === 0 && <EmptyRow cols={5} text="Расходов пока нет" />}
        {expenses.map((e) => (
          <tr key={e.id} className="hover:bg-slate-50">
            <td className="p-3 font-mono text-slate-500">{fmtDate(e.date)}</td>
            <td className="p-3 font-semibold text-slate-800">{e.category}</td>
            <td className="p-3 text-slate-600">{e.desc}</td>
            <td className="p-3 font-mono font-bold text-rose-600">{fmtInt(e.amount)} сом</td>
            <td className="p-3 font-mono text-purple-700">Счет {e.accountCode}</td>
          </tr>
        ))}
      </DataTable>

      {open && <ExpenseModal onClose={() => setOpen(false)} />}
    </section>
  );
}
