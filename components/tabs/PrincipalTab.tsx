'use client';

import AgentReport from '../AgentReport';
import { useState } from 'react';
import { HandCoins, Printer, Send } from 'lucide-react';
import { defaultReportPeriod } from '@/lib/calc';
import { fmtDate, fmtInt, fmtRate } from '@/lib/format';
import type { PrincipalTxType } from '@/lib/types';
import { useStore } from '@/store/useStore';
import { useSummary } from '@/store/hooks';
import TransferModal from '../modals/TransferModal';
import { Badge, Btn, DataTable, EmptyRow, TabHeader } from '../ui/primitives';

export default function PrincipalTab() {
  const txs = useStore((s) => s.principalTransactions);
  const accounts = useStore((s) => s.accounts);
  const reportPeriod = useStore((s) => s.reportPeriod);
  const setReportPeriod = useStore((s) => s.setReportPeriod);
  const { payableRub } = useSummary();
  const [modal, setModal] = useState<PrincipalTxType | null>(null);

  const period = reportPeriod || defaultReportPeriod(txs);
  const names = new Map(accounts.map(a => [a.id, a.name]));
  const accountName = (id: string) => names.get(id) ?? '—';

  return (
    <>
      <section className="space-y-4">
        <TabHeader title="Расчёты с принципалом" subtitle="100% перевод в РФ и возврат 50% агентского вознаграждения">
          <Btn tone="blue" onClick={() => setModal('send_to_principal')}>
            <Send size={16} />
            Перечислить в РФ
          </Btn>
          <Btn onClick={() => setModal('receive_reward')}>
            <HandCoins size={16} />
            Принять вознаграждение
          </Btn>
          <div className="flex items-center gap-2 flex-wrap">
            <input
              type="month" name="month"
              value={period}
              onChange={(e) => setReportPeriod(e.target.value)}
              aria-label="Период отчета агента"
              className="p-1 border rounded text-xs font-mono"
            />
            <Btn tone="dark" onClick={() => window.print()}>
              <Printer size={16} />
              Печать отчёта
            </Btn>
          </div>
        </TabHeader>

        <DataTable
          columns={[
            { label: 'Дата' },
            { label: 'Операция' },
            { label: 'Сумма RUB' },
            { label: 'Курс НБКР' },
            { label: 'Сумма KGS' },
            { label: 'Счет' },
            { label: 'Статус', className: 'text-right' },
          ]}
          header={
            <div className="p-3 border-b border-slate-100 flex justify-between items-center text-xs">
              <span className="font-bold text-slate-700">Транзитные операции с Принципалом</span>
              <span>
                Кредиторка 3110: <b className="font-mono text-amber-600">{fmtInt(payableRub)} руб.</b>
              </span>
            </div>
          }
        >
          {txs.length === 0 && <EmptyRow cols={7} text="Операций с Принципалом пока нет" />}
          {txs.map((t) => (
            <tr key={t.id} className="hover:bg-slate-50">
              <td className="p-3 font-mono text-slate-500">{fmtDate(t.date)}</td>
              <td className="p-3">
                <div className="font-semibold text-slate-800">{t.desc}</div>
                <Badge tone={t.type === 'send_to_principal' ? 'blue' : 'emerald'} className="mt-0.5 inline-block">
                  {t.type === 'send_to_principal' ? 'Транзит 100%' : 'Вознаграждение 50%'}
                </Badge>
              </td>
              <td className="p-3 font-mono font-semibold">{fmtInt(t.rub)} руб.</td>
              <td className="p-3 font-mono text-slate-500">{fmtRate(t.rate)}</td>
              <td className="p-3 font-mono font-semibold">{fmtInt(t.kgs)} сом</td>
              <td className="p-3 text-slate-600">{accountName(t.accountId)}</td>
              <td className="p-3 text-right">
                <Badge tone="emerald">Проведено</Badge>
              </td>
            </tr>
          ))}
        </DataTable>

        {modal && <TransferModal kind={modal} onClose={() => setModal(null)} />}
      </section>
      <AgentReport />
    </>
  );
}
