'use client';

import { useState } from 'react';
import { BanknoteArrowUp } from 'lucide-react';
import { fmtInt, fmtRate } from '@/lib/format';
import { useStore } from '@/store/useStore';
import { useSummary } from '@/store/hooks';
import PayTaxModal from '../modals/PayTaxModal';
import { Badge, Btn, DataTable, EmptyRow, TabHeader } from '../ui/primitives';

export default function TaxesTab() {
  const rate = useStore((s) => s.config.agentTaxRate);
  const txs = useStore((s) => s.principalTransactions).filter((t) => t.type === 'receive_reward');
  const { taxAccrued, taxPaid, taxDue } = useSummary();
  const [open, setOpen] = useState(false);

  return (
    <section className="space-y-4">
      <TabHeader
        title={`Единый налог ${rate}% (Кассовый метод)`}
        subtitle="Налог рассчитывается строго от фактически поступившего вознаграждения в сомах"
      >
        <Btn onClick={() => setOpen(true)}>
          <BanknoteArrowUp size={12} />
          Провести уплату налога в ГНС
        </Btn>
      </TabHeader>

      <DataTable
        columns={[
          { label: 'Дата' },
          { label: 'Операция' },
          { label: 'Вознаграждение (RUB)' },
          { label: 'Курс НБКР' },
          { label: 'База (KGS)' },
          { label: `Налог ${rate}%` },
          { label: 'Статус' },
        ]}
        header={
          <div className="p-3 border-b border-slate-100 flex gap-5 text-xs">
            <span>Начислено: <b className="font-mono">{fmtInt(taxAccrued)} сом</b></span>
            <span>Уплачено: <b className="font-mono text-emerald-700">{fmtInt(taxPaid)} сом</b></span>
            <span>К уплате: <b className="font-mono text-rose-600">{fmtInt(taxDue)} сом</b></span>
          </div>
        }
      >
        {txs.length === 0 && <EmptyRow cols={7} text="Вознаграждение ещё не поступало — налог не начислен" />}
        {txs.map((t) => (
          <tr key={t.id} className="hover:bg-slate-50">
            <td className="p-3 font-mono text-slate-500">{t.date}</td>
            <td className="p-3 font-semibold text-slate-800">{t.desc}</td>
            <td className="p-3 font-mono">{fmtInt(t.rub)} ₽</td>
            <td className="p-3 font-mono text-slate-500">{fmtRate(t.rate)}</td>
            <td className="p-3 font-mono">{fmtInt(t.kgs)} сом</td>
            <td className="p-3 font-mono font-bold text-rose-600">{fmtInt(t.tax)} сом</td>
            <td className="p-3">
              <Badge tone="amber">Начислен</Badge>
            </td>
          </tr>
        ))}
      </DataTable>

      {open && <PayTaxModal onClose={() => setOpen(false)} />}
    </section>
  );
}
