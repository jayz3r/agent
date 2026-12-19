'use client';

import { usePreferences } from '@/components/Preferences';

import { useState } from 'react';
import { num } from '@/lib/format';
import { useStore } from '@/store/useStore';
import { Field, Modal, inputCls, monoCls } from '../ui/primitives';
import AccountSelect from './AccountSelect';

export default function StudentModal({ onClose }: { onClose: () => void }) {
  const { t } = usePreferences();
  const addStudent = useStore((s) => s.addStudent);
  const accounts = useStore((s) => s.accounts).filter((a) => a.currency === 'KGS');

  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [course, setCourse] = useState(t('Fullstack Разработка (РФ)'));
  const [costRub, setCostRub] = useState('40000');
  const [initialPay, setInitialPay] = useState('0');
  const [accountId, setAccountId] = useState(accounts[0]?.id ?? '');

  const submit = async () => {
    const ok = await addStudent({
      name,
      phone,
      course,
      rubCost: num(costRub, 40000),
      initialPayKgs: num(initialPay, 0),
      accountId: num(initialPay, 0) > 0 ? accountId : undefined,
    });
    if (ok) onClose();
  };

  return (
    <Modal title={t('Добавить ученика (сч. 1210)')} onClose={onClose} onSubmit={submit} submitDisabled={num(initialPay, 0) > 0 && !accountId} size="md">
      <Field label={t('ФИО Ученика:')}>
        <input name="name" required autoComplete="off" value={name} onChange={(e) => setName(e.target.value)} placeholder="Исаев Данияр" className={inputCls} />
      </Field>
      <div className="grid grid-cols-2 gap-2">
        <Field label={t('Телефон:')}>
          <input name="phone" autoComplete="off" type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+996 555 12-34-56" className={inputCls} />
        </Field>
        <Field label={t('Курс:')}>
          <input name="course" autoComplete="off" value={course} onChange={(e) => setCourse(e.target.value)} className={inputCls} />
        </Field>
      </div>
      <div className="grid grid-cols-2 gap-2">
        <Field label={t('Стоимость курса (RUB):')}>
          <input name="costRub" autoComplete="off" type="number" step="0.01" value={costRub} onChange={(e) => setCostRub(e.target.value)} className={monoCls} />
        </Field>
        <Field label={t('Первичная оплата (сом):')}>
          <input name="initialPay" autoComplete="off" type="number" step="0.01" value={initialPay} onChange={(e) => setInitialPay(e.target.value)} className={monoCls} />
        </Field>
      </div>
      {num(initialPay, 0) > 0 && (
        <AccountSelect label={t('Счёт зачисления:')} accounts={accounts} value={accountId} onChange={setAccountId} />
      )}
    </Modal>
  );
}
