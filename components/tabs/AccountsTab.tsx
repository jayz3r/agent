'use client';

import { useState } from 'react';
import { Banknote, Landmark, Plus } from 'lucide-react';
import { fmt } from '@/lib/format';
import { useStore } from '@/store/useStore';
import AccountModal from '../modals/AccountModal';
import { Btn, TabHeader } from '../ui/primitives';

export default function AccountsTab() {
  const accounts = useStore((s) => s.accounts);
  const [open, setOpen] = useState(false);

  return (
    <section className="space-y-4">
      <TabHeader title="Банковские расчетные счета и кассы (1110 / 1120)" subtitle="Управление счетами и остатками">
        <Btn onClick={() => setOpen(true)}>
          <Plus size={12} />
          Добавить счет
        </Btn>
      </TabHeader>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {accounts.map((a) => {
          const Icon = a.type === 'bank' ? Landmark : Banknote;
          return (
            <div key={a.id} className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
              <div className="flex justify-between items-start">
                <span className={`p-1.5 rounded-lg ${a.type === 'bank' ? 'bg-blue-50 text-blue-600' : 'bg-amber-50 text-amber-600'}`}>
                  <Icon size={16} />
                </span>
                <span className="text-[10px] font-mono bg-slate-100 text-slate-600 px-2 py-0.5 rounded">
                  {a.type === 'bank' ? '1110' : '1120'} • {a.currency}
                </span>
              </div>
              <div className="mt-2 text-xs font-semibold text-slate-700">{a.name}</div>
              <div className="text-lg font-bold font-mono text-slate-900 mt-0.5">
                {fmt(a.balance)} <span className="text-xs text-slate-400">{a.currency === 'KGS' ? 'сом' : '₽'}</span>
              </div>
            </div>
          );
        })}
      </div>

      {open && <AccountModal onClose={() => setOpen(false)} />}
    </section>
  );
}
