'use client';

import { usePreferences } from '@/components/Preferences';

import { useState } from 'react';
import { fmtInt } from '@/lib/format';
import { useStore } from '@/store/useStore';
import { useSummary } from '@/store/hooks';
import { Modal } from '../ui/primitives';
import AccountSelect from './AccountSelect';

export default function PayTaxModal({ onClose }: { onClose: () => void }) {
  const { t } = usePreferences();
  const payTaxes = useStore((s) => s.payTaxes);
  const accounts = useStore((s) => s.accounts).filter((a) => a.currency === 'KGS');
  const { taxDue } = useSummary();
  const [accountId, setAccountId] = useState(accounts[0]?.id ?? '');

  return (
    <Modal
      title={t('Уплата налога в ГНС КР')}
      onClose={onClose}
      onSubmit={async () => {
        if (await payTaxes(accountId)) onClose();
      }}
      submitLabel={t('Уплатить')}
      submitDisabled={accounts.length === 0 || taxDue <= 0}
    >
      <p className="text-slate-500">
        {t('К уплате:')} <b className="font-mono text-rose-600">{fmtInt(taxDue)} сом</b>
      </p>
      {taxDue <= 0 && <p className="text-emerald-700">{t('Начисленный налог уже уплачен.')}</p>}
      <AccountSelect label={t('Списать со счёта:')} accounts={accounts} value={accountId} onChange={setAccountId} />
    </Modal>
  );
}
