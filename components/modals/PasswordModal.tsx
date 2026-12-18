'use client';

import { useState } from 'react';
import { toast } from '@/lib/toast';
import { useStore } from '@/store/useStore';
import { Field, Modal, inputCls } from '../ui/primitives';

export default function PasswordModal({ onClose }: { onClose: () => void }) {
  const changePassword = useStore((s) => s.changePassword);
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [repeat, setRepeat] = useState('');

  const submit = async () => {
    if (next.length < 8) return void toast.error('Пароль: минимум 8 символов');
    if (next !== repeat) return void toast.error('Пароли не совпадают');
    if (await changePassword(current, next)) onClose();
  };

  return (
    <Modal title="Смена пароля" onClose={onClose} onSubmit={submit}>
      <Field label="Текущий пароль:">
        <input name="current" type="password" required autoComplete="current-password" value={current} onChange={(e) => setCurrent(e.target.value)} className={inputCls} />
      </Field>
      <Field label="Новый пароль (минимум 8 символов):">
        <input name="next" type="password" required autoComplete="new-password" value={next} onChange={(e) => setNext(e.target.value)} className={inputCls} />
      </Field>
      <Field label="Повторите новый пароль:">
        <input name="repeat" type="password" required autoComplete="new-password" value={repeat} onChange={(e) => setRepeat(e.target.value)} className={inputCls} />
      </Field>
    </Modal>
  );
}
