'use client';

import { usePreferences } from '@/components/Preferences';

import { useDeferredValue, useMemo, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { HandCoins, Plus, Search, Trash } from 'lucide-react';
import { paymentTotals, studentStatus } from '@/lib/calc';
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

const filters = ['all', 'unpaid', 'partial', 'paid'] as const;

export default function StudentsTab() {
  const { t, ky } = usePreferences();
  const students = useStore((s) => s.students);
  const payments = useStore((s) => s.payments);
  const deleteStudent = useStore((s) => s.deleteStudent);
  const [addOpen, setAddOpen] = useState(false);
  const [payFor, setPayFor] = useState<Student | null>(null);

  const [search, setSearch] = useState('');
  const query = useDeferredValue(search.trim().toLowerCase());
  const matched = useMemo(() => query
    ? students.filter(s => [s.name, s.phone, s.course].some(value => value.toLowerCase().includes(query)))
    : students, [students, query]);
  const totals = useMemo(() => paymentTotals(payments), [payments]);
  const requested = useSearchParams().get('payment');
  const filter = filters.find(key => key === requested) ?? 'all';
  const groups = useMemo(() => {
    const byStatus: Record<keyof typeof STATUS, Student[]> = { paid: [], partial: [], unpaid: [] };
    for (const student of matched) {
      byStatus[studentStatus(student.kgsCost, totals.get(student.id) ?? 0)].push(student);
    }
    return { all: matched, ...byStatus };
  }, [matched, totals]);
  const visible = groups[filter];
  const canDelete = useStore(s => s.me && s.permissions[s.me.role].deleteOp);

  return (
    <section className="students space-y-4">
      <TabHeader title={t('Ученики')} subtitle={t('Счёт 1210 · Оплата в сомах по курсу на день сделки')}>
        <Btn onClick={() => setAddOpen(true)}>
          <Plus size={16} />
          {t('Добавить ученика')}
        </Btn>
      </TabHeader>

      <div className="student-tools">
        <div className="payment-options" role="group" aria-label={t('Статус оплаты')}>
          {filters.map(key => (
            <button key={key} aria-pressed={filter === key} onClick={() => {
              const url = new URL(window.location.href);
              if (key === 'all') url.searchParams.delete('payment');
              else url.searchParams.set('payment', key);
              window.history.replaceState(null, '', url);
            }}>
              {t(key === 'all' ? 'Все' : STATUS[key].label)} <span>{groups[key].length}</span>
            </button>
          ))}
        </div>
        <label className="student-search">
          <Search size={17} aria-hidden="true" />
          <input name="search" type="search" placeholder={t('Имя, телефон или курс…')} aria-label={t('Поиск учеников')}
            autoComplete="off" value={search} onChange={e => setSearch(e.target.value)} />
        </label>
      </div>
      <DataTable
        columns={[
          { label: t('ФИО / Контакт') },
          { label: t('Курс') },
          { label: t('Стоимость') },
          { label: t('Оплачено (KGS)') },
          { label: t('Долг (1210)') },
          { label: t('Статус') },
          { label: t('Действия'), className: 'text-right' },
        ]}
      >
        {students.length === 0 && <EmptyRow cols={7} text={t('Учеников пока нет — добавьте первого')} />}
        {students.length > 0 && !visible.length && <EmptyRow cols={7} text={t('Измените поиск или статус оплаты.')} />}
        {visible.map((s) => {
          const paid = totals.get(s.id) ?? 0;
          const debt = Math.max(0, s.kgsCost - paid);
          const st = STATUS[studentStatus(s.kgsCost, paid)];
          return (
            <tr key={s.id} className="hover:bg-slate-50">
              <td className="p-3">
                <div className="flex items-center gap-3">
                  <span className="avatar shrink-0" aria-hidden="true">{s.name.charAt(0)}</span>
                  <div>
                    <div className="font-bold text-slate-900">{s.name}</div>
                    <div className="text-xs text-slate-500 font-mono">{s.phone}</div>
                  </div>
                </div>
              </td>
              <td className="p-3 text-slate-600">{s.course}</td>
              <td className="p-3 font-mono">
                <b>{fmtInt(s.kgsCost)} сом</b> <span className="text-xs text-slate-500">{fmtInt(s.rubCost)} руб.</span>
              </td>
              <td className="p-3 font-mono text-emerald-700 font-semibold">{fmtInt(paid)} сом</td>
              <td className={`p-3 font-mono font-semibold ${debt > 0 ? 'text-rose-600' : 'text-slate-500'}`}>{fmtInt(debt)} сом</td>
              <td className="p-3">
                <Badge tone={st.tone}>{t(st.label)}</Badge>
              </td>
              <td className="p-3 text-right">
                <div className="flex items-center justify-end gap-3">
                  {debt > 0 && (
                    <button onClick={() => setPayFor(s)} className="text-emerald-700 hover:text-emerald-900 font-semibold inline-flex items-center gap-1">
                      <HandCoins size={16} />
                      {t('Принять оплату')}
                    </button>
                  )}
                  {canDelete && <IconBtn onClick={() => { if (window.confirm((ky ? `«${s.name}» жазуусу өчүрүлсүнбү? Бул аракетти артка кайтаруу мүмкүн эмес.` : `Удалить запись «${s.name}»? Это действие нельзя отменить.`))) void deleteStudent(s.id); }} aria-label={(ky ? `Өчүрүү — ${s.name}` : `Удалить ${s.name}`)}>
                    <Trash size={16} />
                  </IconBtn>}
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
