'use client';

import { useEffect, useState, type ButtonHTMLAttributes, type FormEvent, type ReactNode } from 'react';
import { X } from 'lucide-react';

// ---------- buttons ----------
const TONES = {
  emerald: 'bg-emerald-600 hover:bg-emerald-700 text-white',
  blue: 'bg-blue-600 hover:bg-blue-700 text-white',
  slate: 'bg-slate-800 hover:bg-slate-900 text-white',
  dark: 'bg-slate-800 hover:bg-slate-900 text-emerald-400',
  amber: 'bg-amber-600 hover:bg-amber-700 text-white',
  outline: 'border border-slate-300 text-slate-600 hover:bg-slate-100',
} as const;

export function Btn({
  tone = 'emerald',
  className = '',
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { tone?: keyof typeof TONES }) {
  return (
    <button
      type="button"
      {...props}
      className={`px-3 py-1.5 text-xs font-semibold rounded-lg shadow-sm inline-flex items-center gap-1.5 transition disabled:opacity-50 disabled:cursor-not-allowed focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-500 ${TONES[tone]} ${className}`}
    />
  );
}

export function IconBtn({ className = '', ...props }: ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      type="button"
      {...props}
      className={`text-slate-400 hover:text-rose-600 focus-visible:outline-2 focus-visible:outline-emerald-500 rounded ${className}`}
    />
  );
}

// ---------- badges ----------
export function Badge({
  tone,
  children,
  className = '',
}: {
  tone: 'emerald' | 'blue' | 'amber' | 'rose' | 'purple';
  children: ReactNode;
  className?: string;
}) {
  return (
    <span className={`px-2 py-0.5 rounded text-[10px] font-semibold badge-soft-${tone} ${className}`}>{children}</span>
  );
}

// ---------- form bits ----------
export const inputCls =
  'w-full p-2 border rounded focus:outline-none focus:ring-2 focus:ring-emerald-500/40 focus:border-emerald-500';
export const monoCls = `${inputCls} font-mono`;
export const selectCls = `${inputCls} bg-white`;

export function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="block">
      <span className="block text-slate-600 mb-1">{label}</span>
      {children}
    </label>
  );
}

// ---------- modal ----------
export function Modal({
  title,
  onClose,
  onSubmit,
  submitLabel = 'Сохранить',
  submitDisabled,
  size = 'sm',
  children,
}: {
  title: string;
  onClose: () => void;
  onSubmit: () => void | Promise<void>;
  submitLabel?: string;
  submitDisabled?: boolean;
  size?: 'sm' | 'md';
  children: ReactNode;
}) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  // Blocks double submits while the request is in flight.
  const [pending, setPending] = useState(false);
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (pending) return;
    setPending(true);
    try {
      await onSubmit();
    } finally {
      setPending(false);
    }
  };

  return (
    <div
      className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <form
        onSubmit={submit}
        className={`bg-white rounded-xl w-full ${size === 'md' ? 'max-w-md' : 'max-w-sm'} shadow-xl p-5 text-xs space-y-3`}
      >
        <div className="flex justify-between items-center border-b pb-2">
          <h4 className="font-bold text-slate-800">{title}</h4>
          <button type="button" onClick={onClose} aria-label="Закрыть" className="text-slate-400 hover:text-slate-700">
            <X size={14} />
          </button>
        </div>
        {children}
        <div className="flex justify-end space-x-2 pt-2 border-t">
          <button type="button" onClick={onClose} className="px-3 py-1 border rounded text-slate-600 hover:bg-slate-50">
            Отмена
          </button>
          <button
            type="submit"
            disabled={submitDisabled || pending}
            className="px-3 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded font-semibold disabled:opacity-50"
          >
            {pending ? 'Выполняется…' : submitLabel}
          </button>
        </div>
      </form>
    </div>
  );
}

// ---------- tab layout ----------
export function TabHeader({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <div className="flex justify-between items-center gap-3">
      <div>
        <h3 className="text-sm font-bold text-slate-800">{title}</h3>
        {subtitle && <p className="text-xs text-slate-500">{subtitle}</p>}
      </div>
      {children && <div className="flex items-center gap-2">{children}</div>}
    </div>
  );
}

export function DataTable({
  columns,
  children,
  mono = false,
  header,
}: {
  columns: { label: string; className?: string }[];
  children: ReactNode;
  mono?: boolean;
  header?: ReactNode;
}) {
  return (
    <div className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-sm">
      {header}
      <div className="overflow-x-auto custom-scroll">
        <table className={`w-full text-left text-xs ${mono ? 'font-mono' : ''}`}>
          <thead className={`bg-slate-50 border-b border-slate-200 text-slate-500 font-medium ${mono ? 'font-sans' : ''}`}>
            <tr>
              {columns.map((c) => (
                <th key={c.label} className={`p-3 ${c.className ?? ''}`}>
                  {c.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">{children}</tbody>
        </table>
      </div>
    </div>
  );
}

export function EmptyRow({ cols, text }: { cols: number; text: string }) {
  return (
    <tr>
      <td colSpan={cols} className="p-6 text-center text-slate-400">
        {text}
      </td>
    </tr>
  );
}
