'use client';

import { usePreferences } from '@/components/Preferences';

import { useState } from 'react';
import { Calculator, Trash, UserPlus } from 'lucide-react';
import { fmtInt } from '@/lib/format';
import { useStore } from '@/store/useStore';
import { useSummary } from '@/store/hooks';
import EmployeeModal from '../modals/EmployeeModal';
import { Badge, Btn, DataTable, EmptyRow, IconBtn, TabHeader } from '../ui/primitives';

export default function PayrollTab() {
  const { t, ky } = usePreferences();
  const employees = useStore((s) => s.employees);
  const config = useStore((s) => s.config);
  const deleteEmployee = useStore((s) => s.deleteEmployee);
  const calculatePayroll = useStore((s) => s.calculatePayroll);
  const { payroll } = useSummary();
  const [open, setOpen] = useState(false);

  const canDelete = useStore(s => s.me && s.permissions[s.me.role].deleteOp);

  return (
    <section className="space-y-4">
      <TabHeader
        title={t('Зарплата сотрудников')}
        subtitle={
          <>
            {t('СФ фирмы:')} <b>{config.firmSfRate}%</b> {t('• Спецвычет:')} <b>{config.standardDeduction} сом</b> {t('• СФ работника:')} <b>10%</b> {t('(пенсионер:')} <b>8%</b>{t(') • НДФЛ:')} <b>10%</b>
          </>
        }
      >
        <Btn tone="slate" onClick={() => setOpen(true)}>
          <UserPlus size={16} />
          {t('Добавить сотрудника')}
        </Btn>
        <Btn onClick={calculatePayroll}>
          <Calculator size={16} />
          {t('Начислить зарплату за месяц')}
        </Btn>
      </TabHeader>

      <DataTable
        header={<div className="p-3 border-b border-slate-100 text-xs font-bold text-slate-700">{t('Штатное расписание')}</div>}
        columns={[
          { label: t('ФИО / Должность') },
          { label: t('Статус СФ') },
          { label: t('Оклад (Gross)') },
          { label: t('СФ работника') },
          { label: t('Вычет') },
          { label: t('НДФЛ (10%)') },
          { label: t('На руки (Net)') },
          { label: (ky ? `Иш берүүчүнүн төгүмү (${config.firmSfRate}%)` : `СФ фирмы (${config.firmSfRate}%)`) },
          { label: t('Действие'), className: 'text-right' },
        ]}
      >
        {employees.length === 0 && <EmptyRow cols={9} text={t('Сотрудников пока нет')} />}
        {employees.map((e) => {
          const d = e.details; // calculated on the server
          return (
            <tr key={e.id} className="hover:bg-slate-50">
              <td className="p-3">
                <div className="font-bold text-slate-900">{e.name}</div>
                <div className="text-xs text-slate-500">{e.position}</div>
              </td>
              <td className="p-3">
                <Badge tone={e.isPensioner ? 'amber' : 'blue'}>{e.isPensioner ? t('Пенсионер 8%') : t('Обычный 10%')}</Badge>
              </td>
              <td className="p-3 font-mono font-semibold">{fmtInt(d.gross)}</td>
              <td className="p-3 font-mono text-slate-600">{fmtInt(d.sfEmp)}</td>
              <td className="p-3 font-mono text-slate-600">{fmtInt(d.deduction)}</td>
              <td className="p-3 font-mono text-rose-600">{fmtInt(d.ndfl)}</td>
              <td className="p-3 font-mono font-bold text-emerald-700">{fmtInt(d.net)}</td>
              <td className="p-3 font-mono text-purple-700">{fmtInt(d.sfFirm)}</td>
              <td className="p-3 text-right">
                {canDelete && <IconBtn onClick={() => { if (window.confirm((ky ? `«${e.name}» жазуусу өчүрүлсүнбү? Бул аракетти артка кайтаруу мүмкүн эмес.` : `Удалить запись «${e.name}»? Это действие нельзя отменить.`))) void deleteEmployee(e.id); }} aria-label={(ky ? `Өчүрүү — ${e.name}` : `Удалить ${e.name}`)}>
                  <Trash size={16} />
                </IconBtn>}
              </td>
            </tr>
          );
        })}
        {employees.length > 0 && (
          <tr className="bg-slate-50 font-semibold">
            <td className="p-3 text-slate-700" >{t('Итого')}</td>
            <td />
            <td className="p-3 font-mono">{fmtInt(payroll.gross)}</td>
            <td className="p-3 font-mono">{fmtInt(payroll.sfEmp)}</td>
            <td className="p-3" />
            <td className="p-3 font-mono text-rose-600">{fmtInt(payroll.ndfl)}</td>
            <td className="p-3 font-mono text-emerald-700">{fmtInt(payroll.net)}</td>
            <td className="p-3 font-mono text-purple-700">{fmtInt(payroll.sfFirm)}</td>
            <td className="p-3" />
          </tr>
        )}
      </DataTable>

      {open && <EmployeeModal onClose={() => setOpen(false)} />}
    </section>
  );
}
