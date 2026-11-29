'use client';

import { useState } from 'react';
import { HandCoins, Plus, Trash } from 'lucide-react';
import { paidByStudent, studentStatus } from '@/lib/calc';
import { fmtInt } from '@/lib/format';
import type { Student } from '@/lib/types';
import { useStore } from '@/store/useStore';
import PaymentModal from '../modals/PaymentModal';
import StudentModal from '../modals/StudentModal';
import { Badge, Btn, DataTable, EmptyRow, IconBtn, TabHeader } from '../ui/primitives';

const STATUS = {
  paid: { tone: 'emerald', label: 'Оплачено' },
  partial: { tone: 'amber', label: 'Частично' },
  unpaid: { tone: 'rose', label: 'Не оплачено' },
} as const;

export default function StudentsTab() {
  const students = useStore((s) => s.students);
  const payments = useStore((s) => s.payments);
  const deleteStudent = useStore((s) => s.deleteStudent);
  const [addOpen, setAddOpen] = useState(false);
  const [payFor, setPayFor] = useState<Student | null>(null);

  return (
    <section className="space-y-4">
      <TabHeader title="Ученики (Дебиторская задолженность сч. 1210)" subtitle="Курс: 40 000 руб. Оплата в сомах по курсу на день сделки.">
        <Btn onClick={() => setAddOpen(true)}>
          <Plus size={12} />
          Добавить ученика
        </Btn>
      </TabHeader>

      <DataTable
        columns={[
          { label: 'ФИО / Контакт' },
          { label: 'Курс' },
          { label: 'Стоимость (RUB / KGS)' },
          { label: 'Оплачено (KGS)' },
          { label: 'Долг (1210)' },
          { label: 'Статус' },
          { label: 'Действия', className: 'text-right' },
        ]}
      >
        {students.length === 0 && <EmptyRow cols={7} text="Учеников пока нет — добавьте первого" />}
        {students.map((s) => {
          const paid = paidByStudent(payments, s.id);
          const debt = Math.max(0, s.kgsCost - paid);
          const st = STATUS[studentStatus(s.kgsCost, paid)];
          return (
            <tr key={s.id} className="hover:bg-slate-50">
              <td className="p-3">
                <div className="font-bold text-slate-900">{s.name}</div>
                <div className="text-[10px] text-slate-400 font-mono">{s.phone}</div>
              </td>
              <td className="p-3 text-slate-600">{s.course}</td>
              <td className="p-3 font-mono">
                {fmtInt(s.rubCost)} ₽ / <b>{fmtInt(s.kgsCost)}</b> сом
              </td>
              <td className="p-3 font-mono text-emerald-700 font-semibold">{fmtInt(paid)} сом</td>
              <td className={`p-3 font-mono font-semibold ${debt > 0 ? 'text-rose-600' : 'text-slate-400'}`}>{fmtInt(debt)} сом</td>
              <td className="p-3">
                <Badge tone={st.tone}>{st.label}</Badge>
              </td>
              <td className="p-3 text-right">
                <div className="flex items-center justify-end gap-3">
                  {debt > 0 && (
                    <button onClick={() => setPayFor(s)} className="text-emerald-700 hover:text-emerald-900 font-semibold inline-flex items-center gap-1">
                      <HandCoins size={13} />
                      Принять оплату
                    </button>
                  )}
                  <IconBtn onClick={() => deleteStudent(s.id)} aria-label={`Удалить ${s.name}`}>
                    <Trash size={13} />
                  </IconBtn>
                </div>
              </td>
            </tr>
          );
        })}
      </DataTable>

      {addOpen && <StudentModal onClose={() => setAddOpen(false)} />}
      {payFor && <PaymentModal student={payFor} onClose={() => setPayFor(null)} />}
    </section>
  );
}
