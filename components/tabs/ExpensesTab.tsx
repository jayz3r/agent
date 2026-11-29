'use client';

import { useState } from 'react';
import { Plus, Trash } from 'lucide-react';
import { fmtInt } from '@/lib/format';
import { toast } from '@/lib/toast';
import { useStore } from '@/store/useStore';
import ExpenseModal from '../modals/ExpenseModal';
import { Btn, DataTable, EmptyRow, IconBtn, TabHeader } from '../ui/primitives';

export default function ExpensesTab() {
  const expenses = useStore((s) => s.expenses);
  const [open, setOpen] = useState(false);

  return (
    <section className="space-y-4">
      <TabHeader title="Прочие расходы Агента" subtitle="СДЭК отправка договоров в РФ, банковские комиссии за переводы">
        <Btn onClick={() => setOpen(true)}>
          <Plus size={12} />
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
          { label: 'Действие', className: 'text-right' },
        ]}
      >
        {expenses.length === 0 && <EmptyRow cols={6} text="Расходов пока нет" />}
        {expenses.map((e) => (
          <tr key={e.id} className="hover:bg-slate-50">
            <td className="p-3 font-mono text-slate-500">{e.date}</td>
            <td className="p-3 font-semibold text-slate-800">{e.category}</td>
            <td className="p-3 text-slate-600">{e.desc}</td>
            <td className="p-3 font-mono font-bold text-rose-600">{fmtInt(e.amount)} сом</td>
            <td className="p-3 font-mono text-purple-700">Счет {e.accountCode}</td>
            <td className="p-3 text-right">
              {/* Same as the original prototype: deletion is not implemented, only explained. */}
              <IconBtn onClick={() => toast.info('Удаление расходов доступно только админу в журнале')} aria-label="Удалить расход">
                <Trash size={13} />
              </IconBtn>
            </td>
          </tr>
        ))}
      </DataTable>

      {open && <ExpenseModal onClose={() => setOpen(false)} />}
    </section>
  );
}
