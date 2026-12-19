'use client';

import { usePreferences } from '@/components/Preferences';

import { useState } from 'react';
import type { AccountType, Currency } from '@/lib/types';
import { num } from '@/lib/format';
import { useStore } from '@/store/useStore';
import { Field, Modal, inputCls, monoCls, selectCls } from '../ui/primitives';

export default function AccountModal({ onClose }: { onClose: () => void }) {
  const { t } = usePreferences();
  const addAccount = useStore((s) => s.addAccount);
  const [name, setName] = useState('');
  const [type, setType] = useState<AccountType>('bank');
  const [currency, setCurrency] = useState<Currency>('KGS');
  const [balance, setBalance] = useState('0');

  const submit = async () => {
    if (await addAccount({ name, type, currency, balance: num(balance, 0) })) onClose();
  };

  return (
    <Modal title={t('Добавить счет или кассу')} onClose={onClose} onSubmit={submit}>
      <Field label={t('Название счета:')}>
        <input name="name" required autoComplete="off" value={name} onChange={(e) => setName(e.target.value)} placeholder={t('M-Bank Расчетный счет')} className={inputCls} />
      </Field>
      <div className="grid grid-cols-2 gap-2">
        <Field label={t('Тип:')}>
          <select name="type" autoComplete="off" value={type} onChange={(e) => setType(e.target.value as AccountType)} className={selectCls}>
            <option value="bank">{t('Банк')}</option>
            <option value="cash">{t('Касса')}</option>
          </select>
        </Field>
        <Field label={t('Валюта:')}>
          <select name="currency" autoComplete="off" value={currency} onChange={(e) => setCurrency(e.target.value as Currency)} className={selectCls}>
            <option value="KGS">KGS</option>
            <option value="RUB">RUB</option>
          </select>
        </Field>
      </div>
      <Field label={t('Начальный остаток:')}>
        <input name="balance" autoComplete="off" type="number" step="0.01" value={balance} onChange={(e) => setBalance(e.target.value)} className={monoCls} />
      </Field>
    </Modal>
  );
}
