const intFmt = new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 0 });
const decFmt = new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 2 });

/** 43288 -> "43 288" */
export const fmtInt = (n: number) => intFmt.format(n);
/** 865.76 -> "865,76" */
export const fmt = (n: number) => decFmt.format(n);
export const fmtRate = (n: number) => n.toFixed(4);

export const MONTHS_SHORT = ['Янв', 'Фев', 'Мар', 'Апр', 'Май', 'Июн', 'Июл', 'Авг', 'Сен', 'Окт', 'Ноя', 'Дек'];
export const MONTHS_FULL = [
  'Январь', 'Февраль', 'Март', 'Апрель', 'Май', 'Июнь',
  'Июль', 'Август', 'Сентябрь', 'Октябрь', 'Ноябрь', 'Декабрь',
];

const businessDate = new Intl.DateTimeFormat('ru-RU', { timeZone: 'UTC' });
/** The API sends date-only values. Local time zone shifts must not change their day. */
export const fmtDate = (iso: string) => businessDate.format(new Date(iso));

const pad = (n: number) => String(n).padStart(2, '0');

/** Local date as YYYY-MM-DD */
export const todayISO = () => {
  const d = new Date();
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};

export const formatDateTime = (ts: string) => {
  const d = new Date(ts);
  if (Number.isNaN(d.getTime())) return ts;
  return `${pad(d.getDate())}.${pad(d.getMonth() + 1)}.${d.getFullYear()} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
};

export const uid = (prefix: string) =>
  `${prefix}_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;

/**
 * Parse a form field. Empty or invalid input gives `fallback`; a real 0 stays 0
 * (the original `Number(x) || default` turned 0 into the default).
 */
export function num(value: string, fallback: number): number {
  const trimmed = value.trim().replace(',', '.');
  if (trimmed === '') return fallback;
  const n = Number(trimmed);
  return Number.isFinite(n) ? n : fallback;
}
