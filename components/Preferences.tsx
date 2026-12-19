'use client';

import { createContext, useContext, useState, type ReactNode } from 'react';
import { Moon, Sun, Languages } from 'lucide-react';
import dictionary from '@/lib/ky.json';

const words: Record<string, string> = dictionary;
function translate(value: string): string {
  if (Object.hasOwn(words, value)) return words[value];
  // Preserve names and amounts in notifications assembled by the store.
  return value
    .replace(/^Студент (.+) добавлен$/, 'Окуучу $1 кошулду')
    .replace(/^Сотрудник (.+) добавлен$/, 'Кызматкер $1 кошулду')
    .replace(/^Пользователь (.+) создан$/, 'Колдонуучу $1 түзүлдү')
    .replace(/^Счет (.+) открыт$/, '$1 эсеби ачылды')
    .replace(/^Оплата (.+) сом принята$/, '$1 сом төлөм кабыл алынды')
    .replace(/^Расход (.+) сом списан$/, '$1 сом чыгым эсептен чыгарылды')
    .replace(/^Перечислено (.+) RUB Принципалу$/, 'Принципалга $1 RUB которулду')
    .replace(/^Вознаграждение (.+) RUB получено$/, '$1 RUB сый акы алынды')
    .replace(/^Курс НБКР: /, 'КРУБ курсу: ')
    .replace(/^Сумма превышает долг ученика /, 'Сумма окуучунун карызынан ашат ');
}
const identity = (value: string) => value;
const Context = createContext({ ky: false, dark: false, t: identity, language: () => {}, theme: () => {} });
export const usePreferences = () => useContext(Context);

function remember(key: string, value: string) {
  document.cookie = key + '=' + value + '; Path=/; Max-Age=31536000; SameSite=Lax';
}

export function PreferenceProvider({ children, initialKy, initialDark }: {
  children: ReactNode; initialKy: boolean; initialDark: boolean;
}) {
  const [ky, setKy] = useState(initialKy);
  const [dark, setDark] = useState(initialDark);
  function language() {
    const lang = ky ? 'ru' : 'ky';
    document.documentElement.lang = lang;
    remember('erp_lang', lang);
    setKy(!ky);
  }
  function theme() {
    const mode = dark ? 'light' : 'dark';
    document.documentElement.dataset.theme = mode;
    remember('erp_theme', mode);
    setDark(!dark);
  }
  return <Context.Provider value={{ky, dark, language, theme, t: ky ? translate : identity}}>{children}</Context.Provider>;
}

export function Preferences() {
  const { ky, dark, theme, language } = usePreferences();
  const label = ky ? (dark ? 'Жарык тема' : 'Караңгы тема') : (dark ? 'Светлая тема' : 'Тёмная тема');
  return (
    <div className="preferences">
      <button type="button" className="tool" onClick={language} title={ky ? 'Русский' : 'Кыргызча'}
        aria-label={ky ? 'Русский' : 'Кыргызча'}><Languages size={16} />{ky ? 'RU' : 'КЫР'}</button>
      <button type="button" className="tool" title={label} aria-label={label} onClick={theme}>
        {dark ? <Sun size={18} /> : <Moon size={18} />}
      </button>
    </div>
  );
}
