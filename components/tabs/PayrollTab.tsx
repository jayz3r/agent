'use client';

import { useState } from 'react';
import { Calculator, Trash, UserPlus } from 'lucide-react';
import { fmtInt } from '@/lib/format';
import { useStore } from '@/store/useStore';
import { useSummary } from '@/store/hooks';
import EmployeeModal from '../modals/EmployeeModal';
import { Badge, Btn, DataTable, EmptyRow, IconBtn, TabHeader } from '../ui/primitives';

export default function PayrollTab() {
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
        title="Зарплата сотрудников"
        subtitle={
          <>
            СФ фирмы: <b>{config.firmSfRate}%</b> • Спецвычет: <b>{config.standardDeduction} сом</b> • СФ работника: <b>10%</b> (пенсионер: <b>8%</b>) • НДФЛ: <b>10%</b>
          </>
        }
      >
        <Btn tone="slate" onClick={() => setOpen(true)}>
          <UserPlus size={16} />
          Добавить сотрудника
        </Btn>
        <Btn onClick={calculatePayroll}>
          <Calculator size={16} />
          Начислить зарплату за месяц
        </Btn>
      </TabHeader>

      <DataTable
        header={<div className="p-3 border-b border-slate-100 text-xs font-bold text-slate-700">Штатное расписание</div>}
        columns={[
          { label: 'ФИО / Должность' },
          { label: 'Статус СФ' },
          { label: 'Оклад (Gross)' },
          { label: 'СФ работника' },
          { label: 'Вычет' },
          { label: 'НДФЛ (10%)' },
          { label: 'На руки (Net)' },
          { label: `СФ фирмы (${config.firmSfRate}%)` },
          { label: 'Действие', className: 'text-right' },
        ]}
      >
        {employees.length === 0 && <EmptyRow cols={9} text="Сотрудников пока нет" />}
        {employees.map((e) => {
          const d = e.details; // calculated on the server
          return (
            <tr key={e.id} className="hover:bg-slate-50">
              <td className="p-3">
                <div className="font-bold text-slate-900">{e.name}</div>
                <div className="text-xs text-slate-500">{e.position}</div>
              </td>
              <td className="p-3">
                <Badge tone={e.isPensioner ? 'amber' : 'blue'}>{e.isPensioner ? 'Пенсионер 8%' : 'Обычный 10%'}</Badge>
              </td>
              <td className="p-3 font-mono font-semibold">{fmtInt(d.gross)}</td>
              <td className="p-3 font-mono text-slate-600">{fmtInt(d.sfEmp)}</td>
              <td className="p-3 font-mono text-slate-600">{fmtInt(d.deduction)}</td>
              <td className="p-3 font-mono text-rose-600">{fmtInt(d.ndfl)}</td>
              <td className="p-3 font-mono font-bold text-emerald-700">{fmtInt(d.net)}</td>
              <td className="p-3 font-mono text-purple-700">{fmtInt(d.sfFirm)}</td>
              <td className="p-3 text-right">
                {canDelete && <IconBtn onClick={() => { if (window.confirm(`Удалить запись «${e.name}»? Это действие нельзя отменить.`)) void deleteEmployee(e.id); }} aria-label={`Удалить ${e.name}`}>
                  <Trash size={16} />
                </IconBtn>}
              </td>
            </tr>
          );
        })}
        {employees.length > 0 && (
          <tr className="bg-slate-50 font-semibold">
            <td className="p-3 text-slate-700" >Итого</td>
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
