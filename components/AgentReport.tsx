'use client';

import { usePreferences } from '@/components/Preferences';

import { defaultReportPeriod, paymentTotals } from '@/lib/calc';
import { fmtInt, MONTHS_FULL } from '@/lib/format';
import { useStore } from '@/store/useStore';

/** Printable report; hidden on screen, shown only by window.print() (see AppShell). */
export default function AgentReport() {
  const { t } = usePreferences();
  const config = useStore((s) => s.config);
  const students = useStore((s) => s.students);
  const payments = useStore((s) => s.payments);
  const txs = useStore((s) => s.principalTransactions);
  const reportPeriod = useStore((s) => s.reportPeriod);

  const period = reportPeriod || defaultReportPeriod(txs);
  const [year, month] = period.split('-').map(Number);
  const monthName = MONTHS_FULL[(month || 1) - 1];

  const inPeriod = (date: string) => date.startsWith(period);
  const sentRub = txs.filter((t) => t.type === 'send_to_principal' && inPeriod(t.date)).reduce((a, t) => a + t.rub, 0);
  const rewardRub = txs.filter((t) => t.type === 'receive_reward' && inPeriod(t.date)).reduce((a, t) => a + t.rub, 0);

  const totals = paymentTotals(payments, period);
  const rows = students
    .map((s) => ({
      student: s,
      paidKgs: totals.get(s.id) ?? 0,
    }))
    .filter((r) => r.paidKgs > 0);

  return (
    <div className="hidden print:block p-8 bg-white text-slate-900 text-xs font-serif leading-relaxed">
      <h1 className="text-center text-sm font-bold uppercase">{t('Отчет Агента №')} {String(month).padStart(2, '0')}/{year}</h1>
      <p className="text-center mt-1">
        {t('по Агентскому договору №')} {config.contractNo} {t('за период:')} <b>{t(monthName)} {year} {t('года')}</b>
      </p>

      <div className="flex justify-between mt-4 mb-4">
        <span>{t('г. Бишкек')}</span>
        <span>{t('Дата составления:')} {new Date().toLocaleDateString('ru-RU')}</span>
      </div>

      <p className="mb-3">
        <b>{config.agentName}</b> {t('(Агент, ИНН')} {config.agentInn}{t(') представляет настоящий отчет Принципалу —')} <b>{config.principalName}</b> {t('— о выполнении поручения за указанный период.')}
      </p>

      <p className="font-bold mb-1">{t('Принятые оплаты за обучение:')}</p>
      <table className="w-full border-collapse border border-slate-800 mb-4">
        <thead>
          <tr className="bg-slate-100">
            <th className="border border-slate-800 p-1.5">№</th>
            <th className="border border-slate-800 p-1.5 text-left">{t('ФИО студента')}</th>
            <th className="border border-slate-800 p-1.5 text-left">{t('Курс')}</th>
            <th className="border border-slate-800 p-1.5">{t('Стоимость, RUB')}</th>
            <th className="border border-slate-800 p-1.5">{t('Оплачено за период, KGS')}</th>
          </tr>
        </thead>
        <tbody>
          {rows.length === 0 && (
            <tr>
              <td colSpan={5} className="border border-slate-800 p-2 text-center">{t('Оплат за период не поступало')}</td>
            </tr>
          )}
          {rows.map(({ student, paidKgs }, i) => (
            <tr key={student.id}>
              <td className="border border-slate-800 p-1.5 text-center">{i + 1}</td>
              <td className="border border-slate-800 p-1.5">{student.name}</td>
              <td className="border border-slate-800 p-1.5">{student.course}</td>
              <td className="border border-slate-800 p-1.5 text-right">{fmtInt(student.rubCost)}</td>
              <td className="border border-slate-800 p-1.5 text-right">{fmtInt(paidKgs)}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <p className="mb-1">
        {t('1. Перечислено на расчетный счет Принципала в РФ (100% поступивших средств):')}{' '}
        <b>{fmtInt(sentRub)} {t('рублей РФ')}</b>.
      </p>
      <p className="mb-4">
        {t('2. Агентское вознаграждение (50%), возвращенное Агенту:')} <b>{fmtInt(rewardRub)} {t('рублей РФ')}</b>.
      </p>

      <div className="grid grid-cols-2 gap-10 mt-12">
        <div>
          <p className="font-bold">{t('Агент:')}</p>
          <p>{config.agentShort}</p>
          <p className="mt-8 border-t border-slate-800 pt-1">{t('Подпись / М.П.')}</p>
        </div>
        <div>
          <p className="font-bold">{t('Принципал:')}</p>
          <p>{config.principalName}</p>
          <p className="mt-8 border-t border-slate-800 pt-1">{t('Подпись / М.П.')}</p>
        </div>
      </div>
    </div>
  );
}
