'use client';

import { usePreferences } from '@/components/Preferences';
import { useState } from 'react';
import { Plus, X } from 'lucide-react';
import { agentTax } from '@/lib/calc';
import { fmt, fmtDate, fmtRate, num } from '@/lib/format';
import { cents } from '@/lib/reconciliation';
import type { PrincipalTx, PrincipalTxType } from '@/lib/types';
import { useStore } from '@/store/useStore';
import { usePerms } from '@/store/hooks';
import { Btn, Field, Modal, inputCls, monoCls, selectCls } from '../ui/primitives';
import AccountSelect from './AccountSelect';

export default function TransferModal({ kind, existing, onClose }: {
  kind: PrincipalTxType; existing?: PrincipalTx; onClose: () => void;
}) {
  const { t, ky } = usePreferences();
  const transferPrincipal = useStore((s) => s.transferPrincipal);
  const allocatePrincipal = useStore((s) => s.allocatePrincipal);
  const accounts = useStore((s) => s.accounts);
  const students = useStore((s) => s.students);
  const currencyRate = useStore((s) => s.currencyRate);
  const taxRate = useStore((s) => s.config.agentTaxRate);
  const canSplit = usePerms().students;
  const available = students.filter(s => !existing || s.date <= existing.date);
  const send = kind === 'send_to_principal';
  const [rub, setRub] = useState(existing ? String(existing.rub) : '');
  const [rate, setRate] = useState(fmtRate(currencyRate));
  const [accountId, setAccountId] = useState(accounts.find(a => a.currency === 'KGS')?.id ?? accounts[0]?.id ?? '');
  const [desc, setDesc] = useState('');
  const [parts, setParts] = useState([{ studentId: '', amount: '' }]);
  const update = (i: number, patch: Partial<typeof parts[number]>) =>
    setParts(parts.map((p, j) => j === i ? { ...p, ...patch } : p));

  const kgs = Math.round(num(rub, 0) * num(rate, 0) * 100) / 100;
  const allocations = parts.map(p => ({ studentId: p.studentId, rub: num(parts.length === 1 ? rub : p.amount, 0) }));
  const left = cents(num(rub, 0)) - allocations.reduce((sum, a) => sum + cents(a.rub), 0);
  const invalid = canSplit && (left !== 0 || allocations.some(a => !a.studentId || a.rub <= 0));
  const submit = async () => {
    if (invalid) return;
    const ok = existing
      ? await allocatePrincipal(existing.id, allocations)
      : await transferPrincipal({ kind, rub: num(rub, 0), rate: num(rate, 0), accountId, desc,
          allocations: canSplit ? allocations : undefined });
    if (ok) onClose();
  };

  return (
    <Modal size="md"
      title={existing ? (ky ? 'Студенттер боюнча бөлүштүрүү' : 'Распределить по студентам') : send ? t('Перечислить 100% Принципалу (РФ)') : t('Принять вознаграждение Агента (50%)')}
      onClose={onClose} onSubmit={submit}
      submitLabel={existing ? (ky ? 'Сактоо' : 'Сохранить распределение') : send ? t('Перечислить') : t('Принять')}
      submitDisabled={invalid || (!existing && (!accountId || !rub))}
    >
      {existing ? (
        <div className="rounded-xl bg-slate-50 p-3">
          <b>{fmtDate(existing.date)} · {send ? 'Перевод в РФ' : 'Вознаграждение'} · {fmt(existing.rub)} ₽</b>
          <p className="text-xs mt-1">Операция уже проведена. Распределение сохраняется один раз и не меняет баланс счёта.</p>
        </div>
      ) : <>
        <div className="grid grid-cols-2 gap-2">
          <Field label={t('Сумма (RUB):')}>
            <input name="rub" required min="0.01" type="number" step="0.01" value={rub} onChange={e => setRub(e.target.value)} className={monoCls} />
          </Field>
          <Field label={t('Курс НБКР:')}>
            <input name="rate" required min="0.0001" type="number" step="0.0001" value={rate} onChange={e => setRate(e.target.value)} className={monoCls} />
          </Field>
        </div>
        <p className="text-slate-500">
          {t('В сомах:')} <b>{fmt(kgs)} сом</b>
          {!send && <> {t('• Налог')} {taxRate}%: <b>{fmt(agentTax(kgs, taxRate))} сом</b></>}
        </p>
        <AccountSelect label={send ? t('Списать со счёта:') : t('Зачислить на счёт:')} accounts={accounts} value={accountId} onChange={setAccountId} />
      </>}
      {canSplit ? <fieldset className="space-y-2 min-w-0">
        <legend className="font-semibold mb-2">Студенты · {fmt(num(rub, 0))} ₽</legend>
        {!available.length && <p>На дату операции нет студентов.</p>}
        {parts.map((p, i) => (
          <div className="flex flex-wrap gap-2 items-center" key={i}>
            <select className={selectCls + ' min-w-0 flex-[2_1_165px]'} aria-label={`Студент ${i + 1}`} required
              value={p.studentId} onChange={e => update(i, { studentId: e.target.value })}>
              <option value="">Выберите студента</option>
              {available.map(s => <option key={s.id} value={s.id} disabled={parts.some(other => other !== p && other.studentId === s.id)}>
                {s.name} · {s.course} · {fmtDate(s.date)}
              </option>)}
            </select>
            {parts.length > 1 && <>
              <input className={monoCls + ' min-w-0 flex-[1_1_90px]'} type="number" step="0.01" min="0.01" required
                aria-label={`Сумма в рублях ${i + 1}`} placeholder="Сумма, ₽" value={p.amount} onChange={e => update(i, { amount: e.target.value })} />
              <button type="button" className="tool" aria-label={`Удалить строку ${i + 1}`} onClick={() => setParts(parts.filter(item => item !== p))}><X size={16} /></button>
            </>}
          </div>
        ))}
        <div className="flex gap-2 items-center flex-wrap justify-between">
          {parts.length < available.length && <Btn tone="outline" onClick={() =>
            setParts([...parts, { studentId: '', amount: left > 0 ? String(left / 100) : '' }])}>
            <Plus size={15} />Добавить студента
          </Btn>}
          {parts.length > 1 && <span role="status" className={left ? 'text-amber-700' : 'text-teal-700'}>
            {left < 0 ? 'Превышение' : 'Осталось'}: {fmt(Math.abs(left) / 100)} ₽
          </span>}
        </div>
      </fieldset> : <p>Без доступа к студентам операция сохранится без распределения.</p>}
      {!existing && <Field label={t('Описание (необязательно):')}>
        <input name="desc" autoComplete="off" value={desc} onChange={e => setDesc(e.target.value)} className={inputCls} />
      </Field>}
    </Modal>
  );
}
