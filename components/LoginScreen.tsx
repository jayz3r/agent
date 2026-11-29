'use client';

import { useState, type FormEvent } from 'react';
import { Scale } from 'lucide-react';
import { useStore } from '@/store/useStore';
import { inputCls } from './ui/primitives';

export default function LoginScreen() {
  const login = useStore((s) => s.login);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [pending, setPending] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setPending(true);
    setError('');
    const err = await login(email, password);
    if (err) {
      setError(err);
      setPending(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-900 p-4">
      <form onSubmit={submit} className="bg-white rounded-xl w-full max-w-sm shadow-xl p-6 space-y-4 text-xs">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-emerald-600 flex items-center justify-center text-white shadow">
            <Scale size={18} />
          </div>
          <div>
            <h1 className="font-bold text-sm text-slate-900 leading-tight">Агент-Учет ERP</h1>
            <span className="text-[10px] text-emerald-600 font-semibold uppercase tracking-wider">МСФО КР • Кассовый</span>
          </div>
        </div>

        <label className="block">
          <span className="block text-slate-600 mb-1">Email</span>
          <input
            type="email"
            autoComplete="username"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className={inputCls}
            autoFocus
            required
          />
        </label>
        <label className="block">
          <span className="block text-slate-600 mb-1">Пароль</span>
          <input
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className={inputCls}
            required
          />
        </label>

        {error && (
          <p role="alert" className="p-2 rounded bg-rose-50 border border-rose-200 text-rose-700">
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={pending}
          className="w-full py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-semibold disabled:opacity-50"
        >
          {pending ? 'Входим…' : 'Войти'}
        </button>
      </form>
    </div>
  );
}
