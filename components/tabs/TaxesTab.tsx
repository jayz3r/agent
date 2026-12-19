'use client';

import { usePreferences } from '@/components/Preferences';

import { useState } from 'react';
import { BanknoteArrowUp } from 'lucide-react';
import { fmtDate, fmtInt, fmtRate } from '@/lib/format';
import { useStore } from '@/store/useStore';
import { useSummary } from '@/store/hooks';
import PayTaxModal from '../modals/PayTaxModal';
import { Badge, Btn, DataTable, EmptyRow, TabHeader } from '../ui/primitives';

export default function TaxesTab() {
  const { t, ky } = usePreferences();
  const rate = useStore((s) => s.config.agentTaxRate);
  const txs = useStore((s) => s.principalTransactions).filter((tx) => tx.type === 'receive_reward');
  const { taxAccrued, taxPaid, taxDue } = useSummary();
  const [open, setOpen] = useState(false);

  return (
    <section className="space-y-4">
      <TabHeader
        title={(ky ? `Бирдиктүү салык ${rate}%` : `Единый налог ${rate}%`)}
        subtitle={t('Кассовый метод · Налог с полученного вознаграждения в сомах')}
      >
        <Btn onClick={() => setOpen(true)}>
          <BanknoteArrowUp size={16} />
          {t('Уплатить налог')}
        </Btn>
      </TabHeader>

      <DataTable
        columns={[
          { label: t('Дата') },
          { label: t('Операция') },
          { label: t('Вознаграждение (RUB)') },
          { label: t('Курс НБКР') },
          { label: t('База (KGS)') },
          { label: (ky ? `Салык ${rate}%` : `Налог ${rate}%`) },
          { label: t('Статус') },
        ]}
        header={
          <div className="p-3 border-b border-slate-100 flex gap-5 text-xs">
            <span>{t('Начислено:')} <b className="font-mono">{fmtInt(taxAccrued)} сом</b></span>
            <span>{t('Уплачено:')} <b className="font-mono text-emerald-700">{fmtInt(taxPaid)} сом</b></span>
            <span>{t('К уплате:')} <b className="font-mono text-rose-600">{fmtInt(taxDue)} сом</b></span>
          </div>
        }
      >
        {txs.length === 0 && <EmptyRow cols={7} text={t('Вознаграждение ещё не поступало — налог не начислен')} />}
        {txs.map((tx) => (
          <tr key={tx.id} className="hover:bg-slate-50">
            <td className="p-3 font-mono text-slate-500">{fmtDate(tx.date)}</td>
            <td className="p-3 font-semibold text-slate-800">{tx.desc}</td>
            <td className="p-3 font-mono">{fmtInt(tx.rub)} руб.</td>
            <td className="p-3 font-mono text-slate-500">{fmtRate(tx.rate)}</td>
            <td className="p-3 font-mono">{fmtInt(tx.kgs)} сом</td>
            <td className="p-3 font-mono font-bold text-rose-600">{fmtInt(tx.tax)} сом</td>
            <td className="p-3">
              <Badge tone="amber">{t('Начислен')}</Badge>
            </td>
          </tr>
        ))}
      </DataTable>

      {open && <PayTaxModal onClose={() => setOpen(false)} />}
    </section>
  );
}
