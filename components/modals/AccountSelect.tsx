'use client';

import { usePreferences } from '@/components/Preferences';

import { fmt } from '@/lib/format';
import type { Account } from '@/lib/types';
import { Field, selectCls } from '../ui/primitives';

export default function AccountSelect({
  label = 'Счёт:',
  accounts,
  value,
  onChange,
}: {
  label?: string;
  accounts: Account[];
  value: string;
  onChange: (id: string) => void;
}) {
  const { t } = usePreferences();
  if (accounts.length === 0) {
    return <p className="p-2 rounded bg-amber-50 text-amber-700 border border-amber-200">{t('Нет подходящего счёта. Добавьте счёт на вкладке «Банк и Касса».')}</p>;
  }
  return (
    <Field label={t(label)}>
      <select name="value" autoComplete="off" value={value} onChange={(e) => onChange(e.target.value)} className={selectCls}>
        {accounts.map((a) => (
          <option key={a.id} value={a.id}>
            {a.name} — {fmt(a.balance)} {a.currency}
          </option>
        ))}
      </select>
    </Field>
  );
}
