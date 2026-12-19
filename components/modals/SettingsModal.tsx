'use client';

import { usePreferences } from '@/components/Preferences';

import { useState } from 'react';
import { num } from '@/lib/format';
import { useStore } from '@/store/useStore';
import { Field, Modal, monoCls } from '../ui/primitives';

export default function SettingsModal({ onClose }: { onClose: () => void }) {
  const { t } = usePreferences();
  const config = useStore((s) => s.config);
  const rate = useStore((s) => s.currencyRate);
  const saveSettings = useStore((s) => s.saveSettings);

  const [firmSf, setFirmSf] = useState(String(config.firmSfRate));
  const [deduction, setDeduction] = useState(String(config.standardDeduction));
  const [tax, setTax] = useState(String(config.agentTaxRate));
  const [rateStr, setRateStr] = useState(String(rate));

  const submit = async () => {
    const ok = await saveSettings({
      firmSfRate: num(firmSf, NaN),
      standardDeduction: num(deduction, NaN),
      agentTaxRate: num(tax, NaN),
      currencyRate: num(rateStr, NaN),
    });
    if (ok) onClose();
  };

  return (
    <Modal title={t('Параметры законодательства КР')} onClose={onClose} onSubmit={submit}>
      <Field label={t('СФ фирмы (работодатель) %:')}>
        <input name="firmSf" autoComplete="off" type="number" step="0.01" value={firmSf} onChange={(e) => setFirmSf(e.target.value)} className={monoCls} />
      </Field>
      <Field label={t('Спецвычет по НДФЛ (сом):')}>
        <input name="deduction" autoComplete="off" type="number" step="10" value={deduction} onChange={(e) => setDeduction(e.target.value)} className={monoCls} />
      </Field>
      <Field label={t('Единый налог с вознаграждения агента, %:')}>
        <input name="tax" autoComplete="off" type="number" step="0.01" value={tax} onChange={(e) => setTax(e.target.value)} className={monoCls} />
      </Field>
      <Field label={t('Курс RUB/KGS (НБКР):')}>
        <input name="rateStr" autoComplete="off" type="number" step="0.0001" value={rateStr} onChange={(e) => setRateStr(e.target.value)} className={monoCls} />
      </Field>
    </Modal>
  );
}
