'use client';

import { useState } from 'react';
import { RefreshCw, SlidersHorizontal, TrendingUp } from 'lucide-react';
import type { Config, TabId } from '@/lib/types';
import { fmtRate } from '@/lib/format';
import { useStore } from '@/store/useStore';
import { usePerms } from '@/store/hooks';
import SettingsModal from './modals/SettingsModal';

function tabTitle(tab: TabId, c: Config): string {
  const titles: Record<TabId, string> = {
    dashboard: 'Дашборд и Финансовая аналитика',
    students: 'Ученики (Дебиторская задолженность сч. 1210)',
    principal: 'Взаиморасчеты с Принципалом (РФ) • Модель 50/50',
    accounts: 'Банковские расчетные счета и кассы (1110/1120)',
    payroll: `ФОТ и Зарплата сотрудников (СФ ${c.firmSfRate}%, Спецвычет ${c.standardDeduction})`,
    taxes: `Единый налог ${c.agentTaxRate}% от агентского вознаграждения`,
    expenses: 'Прочие расходы Агента (СДЭК, комиссии)',
    ledger: 'Бухгалтерские проводки (Строго МСФО КР)',
    users: 'Пользователи системы',
    permissions: 'Конструктор прав доступа (RBAC)',
    audit: 'Журнал аудита и безопасность',
  };
  return titles[tab];
}

export default function Header({ tab }: { tab: TabId }) {
  const config = useStore((s) => s.config);
  const rate = useStore((s) => s.currencyRate);
  const refreshRate = useStore((s) => s.refreshRate);
  const perms = usePerms();
  const [settingsOpen, setSettingsOpen] = useState(false);
  const canEditSettings = perms.payroll || perms.taxes;

  return (
    <>
      <header className="h-14 bg-white border-b border-slate-200 flex items-center justify-between px-6 shrink-0 z-10 shadow-sm">
        <div className="flex items-center gap-3 min-w-0">
          <span className="text-sm font-bold text-slate-800 truncate">{tabTitle(tab, config)}</span>
          <span className="text-xs text-slate-400 font-normal shrink-0">
            | {config.agentShort} (Агент), ИНН: {config.agentInn}
          </span>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <div className="flex items-center bg-slate-100 px-2.5 py-1 rounded-lg border border-slate-200 text-xs">
            <TrendingUp size={12} className="text-emerald-600 mr-2" />
            <span className="text-slate-500 font-medium">НБКР Курс RUB/KGS:</span>
            <span className="font-bold text-slate-800 ml-1.5 font-mono">{fmtRate(rate)}</span>
            {canEditSettings && (
              <button
                onClick={refreshRate}
                title="Синхронизировать курс НБКР"
                aria-label="Синхронизировать курс НБКР"
                className="ml-2 text-slate-400 hover:text-emerald-600"
              >
                <RefreshCw size={11} />
              </button>
            )}
          </div>

          {canEditSettings && (
            <button
              onClick={() => setSettingsOpen(true)}
              className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white border border-slate-300 text-slate-700 hover:bg-slate-100 text-xs font-medium shadow-sm transition"
            >
              <SlidersHorizontal size={13} className="text-slate-500" />
              <span>
                Параметры КР (СФ {config.firmSfRate}% / {config.standardDeduction})
              </span>
            </button>
          )}
        </div>
      </header>
      {settingsOpen && <SettingsModal onClose={() => setSettingsOpen(false)} />}
    </>
  );
}
