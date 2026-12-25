'use client';

import { Fragment, useMemo, useState } from 'react';
import { ArrowLeft, ChevronDown, Printer } from 'lucide-react';
import { fmt, fmtDate, fmtRate, todayISO } from '@/lib/format';
import { reconcile, type Amounts } from '@/lib/reconciliation';
import type { PrincipalTx } from '@/lib/types';
import { useStore } from '@/store/useStore';
import TransferModal from './modals/TransferModal';
import { Btn, TabHeader } from './ui/primitives';

const columns = [
  ['cost', 'Стоимость курса'], ['opening', 'На начало'], ['paid', 'Оплачено студентом'],
  ['sent', 'Перечислено в РФ'], ['reward', 'Получено вознаграждение'], ['closing', 'К переводу на конец'],
] as const;

function Figures({ amounts }: { amounts: Amounts }) {
  return columns.map(([key]) => (
    <td key={key} className={key === 'closing' ? 'font-semibold' : ''}>{fmt(amounts[key] / 100)}</td>
  ));
}

export default function Reconciliation({ onBack }: { onBack: () => void }) {
  const students = useStore(s => s.students);
  const payments = useStore(s => s.payments);
  const txs = useStore(s => s.principalTransactions);
  const config = useStore(s => s.config);
  const first = [...payments, ...txs].reduce((min, t) => t.date < min ? t.date : min, todayISO());
  const [from, setFrom] = useState(first);
  const [to, setTo] = useState(todayISO);
  const [expanded, setExpanded] = useState('');
  const [detailed, setDetailed] = useState(false);
  const [existing, setExisting] = useState<PrincipalTx | null>(null);
  const valid = from.length === 10 && to.length === 10 && from <= to;
  const { rows, pending, unknown, total } = useMemo(
    () => reconcile(students, payments, txs, from, to), [students, payments, txs, from, to],
  );
  const empty = !rows.length && !pending.length;

  return (
    <div className="space-y-4 print:space-y-2">
      <div className="print:hidden">
        <Btn tone="outline" className="mb-4" onClick={onBack}><ArrowLeft size={15} />Расчёты с принципалом</Btn>
        <TabHeader title="Акт сверки по студентам" subtitle={config.principalName}>
          <label className="flex items-center gap-2">С
            <input type="date" value={from} onChange={e => setFrom(e.target.value)} />
          </label>
          <label className="flex items-center gap-2">По
            <input type="date" value={to} onChange={e => setTo(e.target.value)} />
          </label>
          <Btn tone="outline" onClick={() => { setFrom(first); setTo(todayISO()); }}>Весь период</Btn>
          <Btn disabled={!valid || empty} onClick={() => window.print()}><Printer size={16} />Печать акта</Btn>
        </TabHeader>
      </div>
      {!valid ? <p role="alert">Укажите обе даты. Начало периода не может быть позже окончания.</p> : <>
        <div className="hidden print:block text-center mb-5">
          <h2 className="text-lg font-bold">Акт сверки взаиморасчётов по студентам</h2>
          <p>{config.agentName} и {config.principalName} по договору № {config.contractNo}</p>
          <p>Составлен {fmtDate(todayISO())}</p>
        </div>
        <div className="act panel">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <h2 className="font-semibold">{fmtDate(from)} — {fmtDate(to)} · Суммы в рублях</h2>
            <label className="flex items-center gap-2 text-sm print:hidden">
              <input type="checkbox" checked={detailed} onChange={e => setDetailed(e.target.checked)} />
              Показать и печатать все операции
            </label>
          </div>
          <div className="overflow-x-auto print:overflow-visible">
            <table className="w-full text-right">
              <thead><tr><th>Студент и курс</th>{columns.map(([key, label]) => <th key={key}>{label}</th>)}</tr></thead>
              <tbody>
                {empty && <tr><td colSpan={7}>За выбранный период нет операций и входящих остатков.</td></tr>}
                {rows.map(r => {
                  const open = detailed || expanded === r.student.id;
                  return <Fragment key={r.student.id}>
                    <tr>
                      <td>
                        <button type="button" aria-expanded={open} disabled={detailed}
                          onClick={() => setExpanded(open ? '' : r.student.id)}
                          className="flex text-left items-center gap-1 font-semibold text-teal-800 print:text-black">
                          <ChevronDown size={15} className={`shrink-0 print:hidden ${open ? 'rotate-180' : ''}`} />
                          {r.student.name}
                        </button>
                        <span className="text-xs text-slate-500">{r.student.course}</span>
                      </td>
                      <Figures amounts={r} />
                    </tr>
                    {open && <tr className={`bg-slate-50 ${detailed ? '' : 'print:hidden'}`}>
                      <td colSpan={7}>
                        <p className="font-medium">Долг за обучение на {fmtDate(to)} · {fmt(r.debtKgs / 100)} сом</p>
                        {!r.movements.length && <p>За период операций не было.</p>}
                        {r.movements.map((m, i) => (
                          <div key={i} className="flex gap-4 py-1 border-b border-slate-200 last:border-0">
                            <span>{fmtDate(m.date)}</span><span className="flex-1">{m.label}</span>
                            <span>{m.kgs !== undefined && `${fmt(m.kgs)} сом · `}Курс {fmtRate(m.rate)}</span>
                            <b className="min-w-24 text-right">{fmt(m.rub)} ₽</b>
                          </div>
                        ))}
                      </td>
                    </tr>}
                  </Fragment>;
                })}
                {!!pending.length && <tr className="text-amber-800"><td>Без распределения</td><Figures amounts={unknown} /></tr>}
                {!empty && <tr className="bg-teal-50 font-bold"><td>Итого</td><Figures amounts={total} /></tr>}
              </tbody>
            </table>
          </div>
          <p className="mt-4 text-xs text-slate-600">
            Остаток к переводу равен остатку на начало плюс оплаты студентов за период за вычетом переводов в РФ.
            Вознаграждение показано отдельно по дате получения.
          </p>
          {!!pending.length && <div className="rounded-xl bg-amber-50 text-amber-950 mt-4 p-4">
            <p className="font-semibold">Есть операции без привязки к студентам</p>
            <p>Они учтены в итогах. Остатки и вознаграждения по отдельным студентам требуют уточнения.</p>
            {pending.map(t => <div key={t.id} className="flex items-center justify-between gap-2 flex-wrap mt-2 print:hidden">
              <span>{fmtDate(t.date)} · {t.type === 'send_to_principal' ? 'Перевод в РФ' : 'Вознаграждение'} · {fmt(t.rub)} ₽</span>
              <Btn tone="outline" onClick={() => setExisting(t)}>Распределить</Btn>
            </div>)}
          </div>}
        </div>
        <div className="hidden print:flex justify-between mt-12 gap-10 break-inside-avoid">
          {[config.agentShort, config.principalName].map((name, i) =>
            <div key={i} className="flex-1">{name}<div className="border-t mt-10">Подпись / М.П.</div></div>)}
        </div>
      </>}
      {existing && <TransferModal kind={existing.type} existing={existing} onClose={() => setExisting(null)} />}
    </div>
  );
}
