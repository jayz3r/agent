'use client';

import { usePreferences } from '@/components/Preferences';

import { useState } from 'react';
import { num } from '@/lib/format';
import { useStore } from '@/store/useStore';
import { Field, Modal, inputCls, monoCls } from '../ui/primitives';

export default function EmployeeModal({ onClose }: { onClose: () => void }) {
  const { t } = usePreferences();
  const addEmployee = useStore((s) => s.addEmployee);
  const defaultDeduction = useStore((s) => s.config.standardDeduction);

  const [name, setName] = useState('');
  const [position, setPosition] = useState('');
  const [gross, setGross] = useState('30000');
  const [isPensioner, setIsPensioner] = useState(false);
  const [deduction, setDeduction] = useState(String(defaultDeduction));

  const submit = async () => {
    const ok = await addEmployee({
      name,
      position,
      gross: num(gross, 0),
      isPensioner,
      // an explicit 0 is kept; only an empty field falls back to the configured default
      deduction: num(deduction, defaultDeduction),
    });
    if (ok) onClose();
  };

  return (
    <Modal title={t('Добавить сотрудника')} onClose={onClose} onSubmit={submit}>
      <Field label={t('ФИО сотрудника:')}>
        <input name="name" required autoComplete="off" value={name} onChange={(e) => setName(e.target.value)} placeholder="Бакыт уулу Нурлан" className={inputCls} />
      </Field>
      <Field label={t('Должность:')}>
        <input name="position" autoComplete="off" value={position} onChange={(e) => setPosition(e.target.value)} placeholder={t('Куратор курса')} className={inputCls} />
      </Field>
      <Field label={t('Оклад Gross (сом):')}>
        <input name="gross" autoComplete="off" type="number" step="0.01" value={gross} onChange={(e) => setGross(e.target.value)} className={monoCls} />
      </Field>
      <div className="p-2.5 bg-slate-50 border rounded space-y-2">
        <label className="flex items-center gap-2">
          <input name="isPensioner" autoComplete="off" type="checkbox" checked={isPensioner} onChange={(e) => setIsPensioner(e.target.checked)} className="rounded accent-emerald-600" />
          <span className="font-medium text-slate-700">{t('Сотрудник пенсионного возраста')}</span>
        </label>
        <div className="text-[10px] text-slate-500">{t('Пенсионеры платят 8% СФ (без ГНПФ). Обычные сотрудники — 10%.')}</div>
        <div className="flex justify-between items-center pt-1 border-t">
          <span>{t('Спецвычет (сом):')}</span>
          <input name="deduction" autoComplete="off" aria-label={t('Спецвычет в сомах')} type="number" step="0.01" value={deduction} onChange={(e) => setDeduction(e.target.value)} className="w-20 p-1 border rounded text-right font-mono" />
        </div>
      </div>
    </Modal>
  );
}
