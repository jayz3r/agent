'use client';

import { usePreferences } from '@/components/Preferences';

import { useState } from 'react';
import { agentTax } from '@/lib/calc';
import { fmtInt, fmtRate, num } from '@/lib/format';
import type { PrincipalTxType } from '@/lib/types';
import { useStore } from '@/store/useStore';
import { Field, Modal, inputCls, monoCls } from '../ui/primitives';
import AccountSelect from './AccountSelect';

export default function TransferModal({ kind, onClose }: { kind: PrincipalTxType; onClose: () => void }) {
  const { t } = usePreferences();
  const transferPrincipal = useStore((s) => s.transferPrincipal);
  const accounts = useStore((s) => s.accounts);
  const currencyRate = useStore((s) => s.currencyRate);
  const taxRate = useStore((s) => s.config.agentTaxRate);

  const send = kind === 'send_to_principal';
  const [rub, setRub] = useState(send ? '40000' : '20000');
  const [rate, setRate] = useState(fmtRate(currencyRate));
  const [accountId, setAccountId] = useState(accounts.find((a) => a.currency === 'KGS')?.id ?? accounts[0]?.id ?? '');
  const [desc, setDesc] = useState('');

  const kgs = Math.round(num(rub, 0) * num(rate, 0));

  const submit = async () => {
    if (await transferPrincipal({ kind, rub: num(rub, 0), rate: num(rate, 0), accountId, desc })) onClose();
  };

  return (
    <Modal
      title={send ? t('Перечислить 100% Принципалу (РФ)') : t('Принять вознаграждение Агента (50%)')}
      onClose={onClose}
      onSubmit={submit}
      submitLabel={send ? t('Перечислить') : t('Принять')}
      submitDisabled={accounts.length === 0}
    >
      <div className="grid grid-cols-2 gap-2">
        <Field label={t('Сумма (RUB):')}>
          <input name="rub" autoComplete="off" type="number" step="0.01" value={rub} onChange={(e) => setRub(e.target.value)} className={monoCls} />
        </Field>
        <Field label={t('Курс НБКР:')}>
          <input name="rate" autoComplete="off" type="number" step="0.0001" value={rate} onChange={(e) => setRate(e.target.value)} className={monoCls} />
        </Field>
      </div>
      <p className="text-slate-500">
        {t('В сомах:')} <b className="font-mono text-slate-800">{fmtInt(kgs)} сом</b>
        {!send && (
          <>
            {' '}{t('• Налог')} {taxRate}%: <b className="font-mono text-rose-600">{fmtInt(agentTax(kgs, taxRate))} сом</b>
          </>
        )}
      </p>
      <AccountSelect label={send ? t('Списать со счёта:') : t('Зачислить на счёт:')} accounts={accounts} value={accountId} onChange={setAccountId} />
      <Field label={t('Описание (необязательно):')}>
        <input name="desc" autoComplete="off" value={desc} onChange={(e) => setDesc(e.target.value)} className={inputCls} />
      </Field>
    </Modal>
  );
}
