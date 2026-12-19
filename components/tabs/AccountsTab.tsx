'use client';

import { usePreferences } from '@/components/Preferences';

import { useState } from 'react';
import { Banknote, Landmark, Plus } from 'lucide-react';
import { fmt } from '@/lib/format';
import { useStore } from '@/store/useStore';
import AccountModal from '../modals/AccountModal';
import { Btn, TabHeader } from '../ui/primitives';

export default function AccountsTab() {
  const { t } = usePreferences();
  const accounts = useStore((s) => s.accounts);
  const [open, setOpen] = useState(false);

  return (
    <section className="space-y-4">
      <TabHeader title={t('Банк и касса')} subtitle={t('Остатки на банковских счетах (1110) и в кассах (1120)')}>
        <Btn onClick={() => setOpen(true)}>
          <Plus size={16} />
          {t('Добавить счет')}
        </Btn>
      </TabHeader>

      {!accounts.length && <p className="account">{t('Счетов пока нет. Добавьте первый счёт или кассу.')}</p>}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
        {accounts.map((a) => {
          const Icon = a.type === 'bank' ? Landmark : Banknote;
          return (
            <div key={a.id} className="account">
              <div className="flex justify-between items-start">
                <span className={`p-1.5 rounded-lg ${a.type === 'bank' ? 'bg-blue-50 text-blue-600' : 'bg-amber-50 text-amber-600'}`}>
                  <Icon size={16} />
                </span>
                <span className="text-xs font-mono bg-slate-100 text-slate-600 px-2 py-0.5 rounded">
                  {a.type === 'bank' ? '1110' : '1120'} • {a.currency}
                </span>
              </div>
              <div className="mt-4 text-sm font-medium text-slate-700">{a.name}</div>
              <div className="text-2xl font-semibold text-slate-900 mt-0.5">
                {fmt(a.balance)} <span className="text-xs text-slate-500">{a.currency === 'KGS' ? 'сом' : 'руб.'}</span>
              </div>
            </div>
          );
        })}
      </div>

      {open && <AccountModal onClose={() => setOpen(false)} />}
    </section>
  );
}
