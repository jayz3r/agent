'use client';

import { usePreferences } from '@/components/Preferences';

import { useState } from 'react';
import {
  ArrowDownLeft, ArrowUpRight, ChartColumn, GraduationCap, Landmark, ReceiptText,
  Table2, UserRoundPlus, Wallet, type LucideIcon,
} from 'lucide-react';
import { fmt, fmtInt } from '@/lib/format';
import { useStore } from '@/store/useStore';
import dynamic from 'next/dynamic';
import { Btn } from '../ui/primitives';
import { usePerms, useSummary } from '@/store/hooks';

const StudentModal = dynamic(() => import('../modals/StudentModal'));
const ExpenseModal = dynamic(() => import('../modals/ExpenseModal'));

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

const russianAxis = new Intl.NumberFormat('ru-RU', { notation: 'compact', maximumFractionDigits: 2 });

const kyrgyzAxis = new Intl.NumberFormat('ky-KG', { notation: 'compact', maximumFractionDigits: 2 });

function Cashflow() {
  const { t, ky } = usePreferences();
  const axisNumber = ky ? kyrgyzAxis : russianAxis;
  const { labels: rawLabels, transit, revenue } = useStore((s) => s.cashflow);
  const labels = rawLabels.map(label => label.replace(/^\S+/, t));
  const [table, setTable] = useState(false);
  const peak = Math.max(0, ...transit, ...revenue);
  const scale = 10 ** Math.floor(Math.log10(peak || 1));
  const ceiling = Math.ceil(peak / scale) * scale;

  return (
    <div className="panel flows">
      <div className="flex justify-between items-center gap-3">
        <h2>{t('Денежные потоки')}</h2>
        <div className="view-switch">
          <button aria-label={t('График')} aria-pressed={!table} onClick={() => setTable(false)}><ChartColumn size={17} /></button>
          <button aria-label={t('Таблица')} aria-pressed={table} onClick={() => setTable(true)}><Table2 size={17} /></button>
        </div>
      </div>
      <p>{t('Последние 6 месяцев, сом')}</p>
      {table ? (
        <div className="overflow-auto">
          <table aria-label={t('Денежные потоки в сомах')}>
            <thead><tr><th>{t('Месяц')}</th><th>{t('Транзит')}</th><th>{t('Выручка')}</th></tr></thead>
            <tbody>{labels.map((month, i) => (
              <tr key={month}><td>{month}</td><td>{fmt(transit[i])}</td><td>{fmt(revenue[i])}</td></tr>
            ))}</tbody>
          </table>
        </div>
      ) : peak > 0 ? (
        <>
          <div className="legend"><span>{t('Транзит 100%')}</span><span>{t('Выручка 50%')}</span></div>
          <div className="plot">
            <div className="ticks" aria-hidden="true">
              {[4,3,2,1,0].map(n => <span key={n}>{axisNumber.format(ceiling * n / 4)}</span>)}
            </div>
            <div className="bars">
              {labels.map((month, i) => (
                <div key={month} className="pair" tabIndex={0} role="img"
                  aria-label={month + t(', транзит') + ' ' + fmt(transit[i]) + t(', выручка') + ' ' + fmt(revenue[i]) + ' сом'}>
                  <i style={{ height: transit[i] / ceiling * 100 + '%' }} />
                  <i style={{ height: revenue[i] / ceiling * 100 + '%' }} />
                  <span>{month.split(' ')[0]}</span>
                  <div aria-hidden="true">{month}<br />{t('Транзит ·')} {fmt(transit[i])} сом<br />{t('Выручка ·')} {fmt(revenue[i])} сом</div>
                </div>
              ))}
            </div>
          </div>
        </>
      ) : <div className="empty-plot">{t('За полгода операций не было')}</div>}
    </div>
  );
}

function Expenses() {
  const { t } = usePreferences();
  const { payroll, taxAccrued, otherExpenses, totalExpenses } = useSummary();
  const items = [
    { label: t('Зарплата на руки'), value: payroll.net, color: '#08796e' },
    { label: t('СФ работников'), value: payroll.sfEmp, color: '#51b6aa' },
    { label: t('НДФЛ'), value: payroll.ndfl, color: '#6a94d4' },
    { label: t('СФ компании'), value: payroll.sfFirm, color: '#9e91cf' },
    { label: t('Единый налог'), value: taxAccrued, color: '#ec8869' },
    { label: t('СДЭК и комиссии'), value: otherExpenses, color: '#edb650' },
  ];
  let end = 0;
  const stops = items.map(({ color, value }) => {
    const start = end;
    end += 100 * value / (totalExpenses || 1);
    return color + ' ' + start + '% ' + end + '%';
  });
  return (
    <div className="panel breakdown">
      <h2>{t('Структура расходов')}</h2>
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
      ) : <div className="empty-plot">{t('Расходов пока нет')}</div>}
    </div>
  );
}

export default function DashboardTab() {
  const { t } = usePreferences();
  const config = useStore((s) => s.config);
  const sum = useSummary();
  const perms = usePerms();
  const [modal, setModal] = useState<'expense' | 'student' | null>(null);
  return (
    <section className="dashboard">
      <header className="overview-title">
        <h1>{t('Финансовый обзор')}</h1>
        <div>
          {perms.expenses && <Btn tone="outline" onClick={() => setModal('expense')}>
            <ReceiptText size={16} />{t('Внести расход')}
          </Btn>}
          {perms.students && <Btn onClick={() => setModal('student')}>
            <UserRoundPlus size={16} />{t('Добавить ученика')}
          </Btn>}
        </div>
      </header>
      <div className="metrics">
        <Metric label={t('Чистая прибыль')} amount={sum.netProfit} hint={t('Выручка за вычетом расходов')} icon={Wallet} />
        <Metric label={t('Выручка')} amount={sum.revenueKgs} hint={t('Вознаграждение агента · 50%')} icon={ArrowDownLeft} />
        <Metric label={t('Расходы')} amount={sum.totalExpenses} hint={t('Зарплата, взносы, налоги и прочее')} icon={ArrowUpRight} />
      </div>
      <div className="charts">
        <Cashflow />
        <Expenses />
      </div>
      <h2>{t('Расчёты и обязательства')}</h2>
      <div className="metrics dues">
        <Metric label={t('Долг учеников')} amount={sum.receivable} hint={t('Дебиторская задолженность · 1210')} icon={GraduationCap} />
        <Metric label={t('К перечислению')} amount={sum.payableRub} hint={t('Принципалу в РФ · 3110')} unit="руб." icon={Landmark} />
        <Metric label={t('Единый налог') + ' ' + config.agentTaxRate + '%'} amount={sum.taxDue} hint={t('К уплате в ГНС КР')} icon={ReceiptText} />
      </div>
      {modal === 'student' && perms.students && <StudentModal onClose={() => setModal(null)} />}
      {modal === 'expense' && perms.expenses && <ExpenseModal onClose={() => setModal(null)} />}
    </section>
  );
}
