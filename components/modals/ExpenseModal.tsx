'use client';

import { useState } from 'react';
import { EXPENSE_CATEGORIES } from '@/lib/constants';
import { num } from '@/lib/format';
import { useStore } from '@/store/useStore';
import { Field, Modal, inputCls, monoCls, selectCls } from '../ui/primitives';
import AccountSelect from './AccountSelect';

export default function ExpenseModal({ onClose }: { onClose: () => void }) {
  const addExpense = useStore((s) => s.addExpense);
  const accounts = useStore((s) => s.accounts).filter((a) => a.currency === 'KGS');

  const [category, setCategory] = useState<string>(EXPENSE_CATEGORIES[0].value);
  const [amount, setAmount] = useState('1500');
  const [desc, setDesc] = useState('');
  const [accountId, setAccountId] = useState(accounts[0]?.id ?? '');

  const submit = async () => {
    if (await addExpense({ category, desc, amount: num(amount, 0), accountId })) onClose();
  };

  return (
    <Modal title="Внести расход" onClose={onClose} onSubmit={submit} submitLabel="Списать" submitDisabled={accounts.length === 0}>
      <Field label="Категория:">
        <select value={category} onChange={(e) => setCategory(e.target.value)} className={selectCls}>
          {EXPENSE_CATEGORIES.map((c) => (
            <option key={c.value} value={c.value}>
              {c.label}
            </option>
          ))}
        </select>
      </Field>
      <Field label="Сумма (сом):">
        <input type="number" value={amount} onChange={(e) => setAmount(e.target.value)} className={monoCls} autoFocus />
      </Field>
      <Field label="Описание:">
        <input value={desc} onChange={(e) => setDesc(e.target.value)} placeholder="Накладная СДЭК №14981" className={inputCls} />
      </Field>
      <AccountSelect label="Списать со счёта:" accounts={accounts} value={accountId} onChange={setAccountId} />
    </Modal>
  );
}
