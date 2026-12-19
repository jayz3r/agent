'use client';

import { usePreferences, Preferences } from '@/components/Preferences';

import { useState } from 'react';
import { ArrowLeftRight, Menu, RefreshCw, Settings, Building2 } from 'lucide-react';
import { fmtRate } from '@/lib/format';
import { useStore } from '@/store/useStore';
import { usePerms } from '@/store/hooks';
import SettingsModal from './modals/SettingsModal';

export default function Header({ openMenu }: { openMenu: () => void }) {
  const { t } = usePreferences();
  const config = useStore((s) => s.config);
  const rate = useStore((s) => s.currencyRate);
  const refreshRate = useStore((s) => s.refreshRate);
  const perms = usePerms();
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [pending, setPending] = useState(false);
  const canEdit = perms.payroll || perms.taxes;

  return (
    <>
      <header className="topline">
        <button className="tool hamburger" onClick={openMenu} aria-label={t('Открыть меню')}><Menu size={20} /></button>
        <Building2 className="company" size={19} />
        <b className="truncate">{config.agentShort}</b>
        <span className="inn">{t('ИНН')} {config.agentInn}</span>
        <div className="exchange" title={t('Курс НБКР')}>
          <ArrowLeftRight size={15} className="text-teal-700" />
          RUB/KGS <b>{fmtRate(rate)}</b>
          {canEdit && (
            <button disabled={pending} onClick={async () => {
              setPending(true);
              try { await refreshRate(); } finally { setPending(false); }
            }} title={t('Обновить курс НБКР')} aria-label={t('Обновить курс НБКР')}>
              <RefreshCw size={15} className={pending ? 'animate-spin' : ''} />
            </button>
          )}
        </div>
        <Preferences />
        {canEdit && (
          <button className="tool" aria-label={t('Настройки')} title={t('Настройки')} onClick={() => setSettingsOpen(true)}>
            <Settings size={19} />
          </button>
        )}
      </header>
      {settingsOpen && <SettingsModal onClose={() => setSettingsOpen(false)} />}
    </>
  );
}
