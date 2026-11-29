'use client';

import { useState } from 'react';
import type { Role } from '@/lib/types';
import { ROLE_LABELS } from '@/lib/constants';
import { useStore } from '@/store/useStore';
import { Field, Modal, inputCls, selectCls } from '../ui/primitives';

const ASSIGNABLE: Exclude<Role, 'admin'>[] = ['director', 'accountant', 'manager'];

export default function UserModal({ onClose }: { onClose: () => void }) {
  const addUser = useStore((s) => s.addUser);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [role, setRole] = useState<Role>('manager');
  const [password, setPassword] = useState('');

  const submit = async () => {
    if (await addUser({ name, email, phone, role, password })) onClose();
  };

  return (
    <Modal title="Создать пользователя" onClose={onClose} onSubmit={submit} submitLabel="Создать">
      <Field label="ФИО:">
        <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Кубанычбеков Алмаз" className={inputCls} autoFocus />
      </Field>
      <Field label="Email / Логин:">
        <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="almaz@agent-edu.kg" className={inputCls} />
      </Field>
      <Field label="Телефон:">
        <input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+996 555 00-00-00" className={inputCls} />
      </Field>
      <Field label="Пароль (минимум 8 символов):">
        <input type="password" autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} className={inputCls} />
      </Field>
      <Field label="Роль:">
        <select value={role} onChange={(e) => setRole(e.target.value as Role)} className={selectCls}>
          {ASSIGNABLE.map((r) => (
            <option key={r} value={r}>
              {ROLE_LABELS[r]}
            </option>
          ))}
        </select>
      </Field>
    </Modal>
  );
}
