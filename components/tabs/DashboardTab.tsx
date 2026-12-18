'use client';

import { useState } from 'react';
import {
  ArrowDownLeft, ArrowUpRight, ChartColumn, GraduationCap, Landmark, ReceiptText,
  Table2, Wallet, type LucideIcon,
} from 'lucide-react';
import { fmt, fmtInt } from '@/lib/format';
import { useStore } from '@/store/useStore';
import { useSummary } from '@/store/hooks';

function Metric({ label, amount, hint, icon: Icon, unit = 'сом' }: {
  label: string; amount: number; hint: string; icon: LucideIcon; unit?: string;
}) {
  return (
    <div className="metric">
      <div><span><Icon size={18} aria-hidden="true" /></span>{label}</div>
      <strong title={fmt(amount) + ' ' + unit}>{fmtInt(amount)} <small>{unit}</small></strong>
      <p>{hint}</p>
    </div>
  );
}

const axisNumber = new Intl.NumberFormat('ru-RU', { notation: 'compact', maximumFractionDigits: 2 });

function Cashflow() {
  const { labels, transit, revenue } = useStore((s) => s.cashflow);
  const [table, setTable] = useState(false);
  const peak = Math.max(0, ...transit, ...revenue);
  const scale = 10 ** Math.floor(Math.log10(peak || 1));
  const ceiling = Math.ceil(peak / scale) * scale;

  return (
    <div className="panel flows">
      <div className="flex justify-between items-center gap-3">
        <h2>Денежные потоки</h2>
        <div className="view-switch">
          <button aria-label="График" aria-pressed={!table} onClick={() => setTable(false)}><ChartColumn size={17} /></button>
          <button aria-label="Таблица" aria-pressed={table} onClick={() => setTable(true)}><Table2 size={17} /></button>
        </div>
      </div>
      <p>Последние 6 месяцев, сом</p>
      {table ? (
        <div className="overflow-auto">
          <table aria-label="Денежные потоки в сомах">
            <thead><tr><th>Месяц</th><th>Транзит</th><th>Выручка</th></tr></thead>
            <tbody>{labels.map((month, i) => (
              <tr key={month}><td>{month}</td><td>{fmt(transit[i])}</td><td>{fmt(revenue[i])}</td></tr>
            ))}</tbody>
          </table>
        </div>
      ) : peak > 0 ? (
        <>
          <div className="legend"><span>Транзит 100%</span><span>Выручка 50%</span></div>
          <div className="plot">
            <div className="ticks" aria-hidden="true">
              {[4,3,2,1,0].map(n => <span key={n}>{axisNumber.format(ceiling * n / 4)}</span>)}
            </div>
            <div className="bars">
              {labels.map((month, i) => (
                <div key={month} className="pair" tabIndex={0} role="img"
                  aria-label={month + ', транзит ' + fmt(transit[i]) + ', выручка ' + fmt(revenue[i]) + ' сом'}>
                  <i style={{ height: transit[i] / ceiling * 100 + '%' }} />
                  <i style={{ height: revenue[i] / ceiling * 100 + '%' }} />
                  <span>{month.split(' ')[0]}</span>
                  <div aria-hidden="true">{month}<br />Транзит · {fmt(transit[i])} сом<br />Выручка · {fmt(revenue[i])} сом</div>
                </div>
              ))}
            </div>
          </div>
        </>
      ) : <div className="empty-plot">За полгода операций не было</div>}
    </div>
  );
}

function Expenses() {
  const { payroll, taxAccrued, otherExpenses, totalExpenses } = useSummary();
  const items = [
    { label: 'Зарплата на руки', value: payroll.net, color: '#08796e' },
    { label: 'СФ работников', value: payroll.sfEmp, color: '#51b6aa' },
    { label: 'НДФЛ', value: payroll.ndfl, color: '#6a94d4' },
    { label: 'СФ компании', value: payroll.sfFirm, color: '#9e91cf' },
    { label: 'Единый налог', value: taxAccrued, color: '#ec8869' },
    { label: 'СДЭК и комиссии', value: otherExpenses, color: '#edb650' },
  ];
  let end = 0;
  const stops = items.map(({ color, value }) => {
    const start = end;
    end += 100 * value / (totalExpenses || 1);
    return color + ' ' + start + '% ' + end + '%';
  });
  return (
    <div className="panel breakdown">
      <h2>Структура расходов</h2>
      {totalExpenses > 0 ? (
        <div>
          <div className="expense-ring" style={{ background: 'conic-gradient(' + stops.join(',') + ')' }}>
            <div><b>{fmtInt(totalExpenses)}</b>сом</div>
          </div>
          <ul>
            {items.map(({label, value, color}) => (
              <li key={label} title={fmt(value) + ' сом'}>
                <i style={{background: color}} /> {label}<b>{fmtInt(value)}</b>
              </li>
            ))}
          </ul>
        </div>
      ) : <div className="empty-plot">Расходов пока нет</div>}
    </div>
  );
}

export default function DashboardTab() {
  const config = useStore((s) => s.config);
  const sum = useSummary();
  return (
    <section className="dashboard">
      <h1>Финансовый обзор</h1>
      <div className="metrics">
        <Metric label="Чистая прибыль" amount={sum.netProfit} hint="Выручка за вычетом расходов" icon={Wallet} />
        <Metric label="Выручка" amount={sum.revenueKgs} hint="Вознаграждение агента · 50%" icon={ArrowDownLeft} />
        <Metric label="Расходы" amount={sum.totalExpenses} hint="Зарплата, взносы, налоги и прочее" icon={ArrowUpRight} />
      </div>
      <div className="charts">
        <Cashflow />
        <Expenses />
      </div>
      <h2>Расчёты и обязательства</h2>
      <div className="metrics dues">
        <Metric label="Долг учеников" amount={sum.receivable} hint="Дебиторская задолженность · 1210" icon={GraduationCap} />
        <Metric label="К перечислению" amount={sum.payableRub} hint="Принципалу в РФ · 3110" unit="руб." icon={Landmark} />
        <Metric label={'Единый налог ' + config.agentTaxRate + '%'} amount={sum.taxDue} hint="К уплате в ГНС КР" icon={ReceiptText} />
      </div>
    </section>
  );
}
