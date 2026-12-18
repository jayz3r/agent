'use client';

import dynamic from 'next/dynamic';
import { useEffect, useRef } from 'react';
import { useStore } from '@/store/useStore';
import LoginScreen from './LoginScreen';
import ToastContainer from './ui/ToastContainer';

const Loading = () => <div className="grid min-h-dvh place-items-center text-sm" role="status">Загрузка…</div>;
const Workspace = dynamic(() => import('./Workspace'), { loading: Loading });

export default function AppShell({ hasSession }: { hasSession: boolean }) {
  const status = useStore((s) => s.status);
  const loadError = useStore((s) => s.loadError);
  const load = useStore((s) => s.load);
  const requested = useRef(false);

  useEffect(() => {
    if (hasSession && !requested.current && status === 'loading') {
      requested.current = true;
      void load();
    }
  }, [hasSession, load, status]);

  if (status === 'loading' && hasSession) return <Loading />;
  return (
    <>
      {status === 'error' ? (
        <main className="min-h-dvh flex flex-col items-center justify-center gap-4 p-6">
          <p role="alert">Не удалось загрузить данные. {loadError}</p>
          <button onClick={() => void load()} className="px-4 py-2 rounded-lg bg-teal-800 text-white">Повторить</button>
        </main>
      ) : status === 'ready' ? <Workspace /> : <LoginScreen />}
      <ToastContainer />
    </>
  );
}
