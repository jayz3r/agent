'use client';

import { usePreferences } from '../Preferences';
import { CircleCheck, CircleX, Info } from 'lucide-react';
import { useToastStore } from '@/lib/toast';

const STYLES = {
  success: 'bg-emerald-50 border-emerald-200 text-emerald-800',
  error: 'bg-rose-50 border-rose-200 text-rose-800',
  info: 'bg-blue-50 border-blue-200 text-blue-800',
} as const;

const ICONS = { success: CircleCheck, error: CircleX, info: Info } as const;

export default function ToastContainer() {
  const { t: translate } = usePreferences();
  const items = useToastStore((s) => s.items);
  return (
    <div
      className="toasts fixed top-4 right-4 max-w-[calc(100vw-32px)] z-[60] flex flex-col gap-2 pointer-events-none print:hidden"
      role="status"
      aria-live="polite"
    >
      {items.map((t) => {
        const Icon = ICONS[t.type];
        return (
          <div
            key={t.id}
            className={`pointer-events-auto p-2.5 rounded-lg shadow-md border text-xs font-medium flex items-center gap-1.5 ${STYLES[t.type]}`}
          >
            <Icon size={14} />
            <span>{translate(t.msg)}</span>
          </div>
        );
      })}
    </div>
  );
}
