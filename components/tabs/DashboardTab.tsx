'use client';

import type { ComponentType, ReactNode } from 'react';
import { Bar, Doughnut } from 'react-chartjs-2';
import { ArcElement, BarElement, CategoryScale, Chart as ChartJS, Legend, LinearScale, Tooltip } from 'chart.js';
import { ChartPie, Coins, GraduationCap, PiggyBank, PlaneTakeoff, ReceiptText, Wallet } from 'lucide-react';
import { fmtInt } from '@/lib/format';
import { useStore } from '@/store/useStore';
import { useSummary } from '@/store/hooks';

ChartJS.register(CategoryScale, LinearScale, BarElement, ArcElement, Tooltip, Legend);

function Kpi({
  label,
  value,
  hint,
  icon: Icon,
  tone,
}: {
  label: string;
  value: ReactNode;
  hint: string;
  icon: ComponentType<{ size?: number }>;
  tone: { badge: string; value: string };
}) {
  return (
    <div className="bg-white p-3.5 rounded-xl border border-slate-200 shadow-sm">
      <div className="flex justify-between items-start">
        <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider">{label}</span>
        <span className={`p-1 rounded text-xs ${tone.badge}`}>
          <Icon size={13} />
        </span>
      </div>
      <div className={`text-base font-bold mt-1 font-mono ${tone.value}`}>{value}</div>
      <div className="text-[9px] text-slate-400 mt-0.5">{hint}</div>
    </div>
  );
}

export default function DashboardTab() {
  const config = useStore((s) => s.config);
  const cashflow = useStore((s) => s.cashflow);
  const sum = useSummary();

  const breakdown = [
    { label: 'Зарплата Net', value: sum.payroll.net, color: '#10b981' },
    { label: 'СФ работников', value: sum.payroll.sfEmp, color: '#14b8a6' },
    { label: 'НДФЛ 10%', value: sum.payroll.ndfl, color: '#3b82f6' },
    { label: `СФ фирмы ${config.firmSfRate}%`, value: sum.payroll.sfFirm, color: '#8b5cf6' },
    { label: `Налог ${config.agentTaxRate}%`, value: sum.taxAccrued, color: '#f43f5e' },
    { label: 'СДЭК и комиссии', value: sum.otherExpenses, color: '#f59e0b' },
  ];

  return (
    <section className="space-y-5">
      <div className="grid grid-cols-2 lg:grid-cols-6 gap-3">
        <Kpi label="Дебиторка (1210)" value={`${fmtInt(sum.receivable)} сом`} hint="Ожидается от студентов" icon={GraduationCap} tone={{ badge: 'bg-blue-50 text-blue-600', value: 'text-slate-900' }} />
        <Kpi label="Транзит Принципалу" value={`${fmtInt(sum.payableRub)} руб.`} hint="Кредиторка 3110 (100%)" icon={PlaneTakeoff} tone={{ badge: 'bg-amber-50 text-amber-600', value: 'text-amber-600' }} />
        <Kpi label="Выручка (50%)" value={`${fmtInt(sum.revenueKgs)} сом`} hint="Кассовый метод (6110)" icon={Coins} tone={{ badge: 'bg-emerald-50 text-emerald-600', value: 'text-emerald-600' }} />
        <Kpi label={`Единый налог ${config.agentTaxRate}%`} value={`${fmtInt(sum.taxDue)} сом`} hint="К уплате в ГНС КР" icon={ReceiptText} tone={{ badge: 'bg-rose-50 text-rose-600', value: 'text-rose-600' }} />
        <Kpi label="Расходы Агента" value={`${fmtInt(sum.totalExpenses)} сом`} hint={`ФОТ, СФ ${config.firmSfRate}%, СДЭК`} icon={Wallet} tone={{ badge: 'bg-purple-50 text-purple-600', value: 'text-purple-600' }} />
        <Kpi label="Чистая прибыль" value={`${fmtInt(sum.netProfit)} сом`} hint="Остаток после расходов" icon={PiggyBank} tone={{ badge: 'bg-teal-50 text-teal-600', value: sum.netProfit < 0 ? 'text-rose-600' : 'text-teal-700' }} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="lg:col-span-2 bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
          <div className="flex justify-between items-center mb-3">
            <h3 className="text-xs font-bold text-slate-800">Денежные потоки (KGS, Сомы)</h3>
            <span className="text-[10px] bg-slate-100 text-slate-600 px-2 py-0.5 rounded font-mono">100% Транзит vs 50% Выручка</span>
          </div>
          <div className="h-60">
            <Bar
              data={{
                labels: cashflow.labels,
                datasets: [
                  { label: 'Транзит 100% (сом)', data: cashflow.transit, backgroundColor: '#93c5fd', borderRadius: 4 },
                  { label: 'Выручка 50% (сом)', data: cashflow.revenue, backgroundColor: '#10b981', borderRadius: 4 },
                ],
              }}
              options={{
                responsive: true,
                maintainAspectRatio: false,
                plugins: { legend: { position: 'bottom', labels: { boxWidth: 10, font: { size: 10 } } } },
                scales: { y: { beginAtZero: true, ticks: { font: { size: 10 } } }, x: { ticks: { font: { size: 10 } } } },
              }}
            />
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex flex-col justify-between">
          <div>
            <div className="flex justify-between items-center mb-1">
              <h3 className="text-xs font-bold text-slate-800">Структура расходов Агента</h3>
              <ChartPie size={13} className="text-slate-400" />
            </div>
            <p className="text-[10px] text-slate-400 mb-2">ФОТ, взносы, налоги, СДЭК и комиссии</p>
            <div className="h-44 relative flex items-center justify-center">
              {sum.totalExpenses > 0 ? (
                <Doughnut
                  data={{
                    labels: breakdown.map((b) => b.label),
                    datasets: [{ data: breakdown.map((b) => Math.round(b.value)), backgroundColor: breakdown.map((b) => b.color), borderWidth: 0 }],
                  }}
                  options={{ responsive: true, maintainAspectRatio: false, cutout: '68%', plugins: { legend: { display: false } } }}
                />
              ) : (
                <span className="text-xs text-slate-400">Расходов пока нет</span>
              )}
            </div>
          </div>
          <ul className="text-[10px] text-slate-600 space-y-1 pt-2 mt-2 border-t border-slate-100">
            {breakdown.map((b) => (
              <li key={b.label} className="flex justify-between">
                <span className="flex items-center gap-1.5">
                  <span className="inline-block w-2 h-2 rounded-full" style={{ backgroundColor: b.color }} />
                  {b.label}
                </span>
                <span className="font-mono font-semibold">{fmtInt(b.value)} сом</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
