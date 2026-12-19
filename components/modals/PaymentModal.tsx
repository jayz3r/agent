'use client';

import { usePreferences } from '@/components/Preferences';

import { useState } from 'react';
import { paidByStudent, round2 } from '@/lib/calc';
import { fmtInt, num } from '@/lib/format';
import type { Student } from '@/lib/types';
import { useStore } from '@/store/useStore';
import { Field, Modal, monoCls } from '../ui/primitives';
import AccountSelect from './AccountSelect';

export default function PaymentModal({ student, onClose }: { student: Student; onClose: () => void }) {
  const { t, ky } = usePreferences();
  const recordPayment = useStore((s) => s.recordPayment);
  const payments = useStore((s) => s.payments);
  const accounts = useStore((s) => s.accounts).filter((a) => a.currency === 'KGS');

  const debt = Math.max(0, round2(student.kgsCost - paidByStudent(payments, student.id)));
  const [amount, setAmount] = useState(String(debt));
  const [accountId, setAccountId] = useState(accounts[0]?.id ?? '');

  const submit = async () => {
    if (await recordPayment({ studentId: student.id, kgs: num(amount, 0), accountId })) onClose();
  };

  return (
    <Modal title={(ky ? `Төлөм кабыл алуу — ${student.name}` : `Принять оплату — ${student.name}`)} onClose={onClose} onSubmit={submit} submitLabel={t('Принять')} submitDisabled={accounts.length === 0}>
      <p className="text-slate-500">
        {t('Долг по курсу:')} <b className="font-mono text-rose-600">{fmtInt(debt)} сом</b>
      </p>
      <Field label={t('Сумма оплаты (сом):')}>
        <input name="amount" autoComplete="off" type="number" step="0.01" value={amount} onChange={(e) => setAmount(e.target.value)} className={monoCls} />
      </Field>
      <AccountSelect label={t('Счёт зачисления:')} accounts={accounts} value={accountId} onChange={setAccountId} />
    </Modal>
  );
}
