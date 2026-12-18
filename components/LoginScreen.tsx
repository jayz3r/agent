'use client';

import { useState, type FormEvent } from 'react';
import { ArrowRight, Eye, EyeOff, LockKeyhole, Mail, MapPin, CircleHelp, LoaderCircle } from 'lucide-react';
import { useStore } from '@/store/useStore';
import Brand from './Brand';

export default function LoginScreen() {
  const login = useStore((s) => s.login);
  const [visible, setVisible] = useState(false);
  const [help, setHelp] = useState(false);
  const [error, setError] = useState('');
  const [pending, setPending] = useState(false);

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (pending) return;
    const data = new FormData(e.currentTarget);
    setPending(true);
    setError('');
    const err = await login(String(data.get('email')).trim(), String(data.get('password')));
    if (err) {
      setError(err);
      setPending(false);
    }
  };

  return (
    <main className="login">
      <div className="login-panel">
        <Brand />
        <form onSubmit={submit} className="login-form" aria-busy={pending}>
          <h1>Вход в систему</h1>
          <p>Введите данные вашей учётной записи</p>
          <label htmlFor="email">Электронная почта</label>
          <div className="entry">
            <Mail size={19} aria-hidden="true" />
            <input id="email" type="email" name="email" autoComplete="username" spellCheck={false}
              placeholder="name@company.kg" required />
          </div>
          <label htmlFor="password">Пароль</label>
          <div className="entry">
            <LockKeyhole size={19} aria-hidden="true" />
            <input id="password" type={visible ? 'text' : 'password'} name="password"
              autoComplete="current-password" placeholder="Введите пароль" required />
            <button type="button" onClick={() => setVisible(!visible)}
              aria-label={visible ? 'Скрыть пароль' : 'Показать пароль'}>
              {visible ? <EyeOff size={20} /> : <Eye size={20} />}
            </button>
          </div>
          {error && <div role="alert" className="mt-4 text-sm text-rose-700">{error}</div>}
          <button type="submit" disabled={pending} className="sign-in">
            {pending ? <>Входим… <LoaderCircle className="animate-spin" size={19} /></> : <>Войти <ArrowRight size={19} /></>}
          </button>
          <button type="button" aria-expanded={help} className="help" onClick={() => setHelp(!help)}>
            <CircleHelp size={16} aria-hidden="true" /> Не получается войти?
          </button>
          {help && <div className="help-text">Проверьте адрес почты, язык клавиатуры и Caps Lock. Если вы забыли пароль, обратитесь к администратору вашей организации.</div>}
        </form>
        <footer>Агент-Учёт ERP <i /> МСФО КР <i /> Кассовый метод</footer>
      </div>
      <figure className="landscape">
        <img src="/issyk-kul-828.avif" alt="" width="1122" height="1402" fetchPriority="high"
          srcSet="/issyk-kul-480.avif 480w, /issyk-kul-828.avif 828w, /issyk-kul-1122.avif 1122w"
          sizes="(max-width: 760px) 100vw, 50vw" />
        <figcaption><MapPin size={16} aria-hidden="true" /> Иссык-Куль, Кыргызстан</figcaption>
      </figure>
    </main>
  );
}
