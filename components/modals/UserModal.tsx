'use client';

import { usePreferences } from '@/components/Preferences';

import { useState } from 'react';
import type { Role } from '@/lib/types';
import { ROLE_LABELS } from '@/lib/constants';
import { useStore } from '@/store/useStore';
import { Field, Modal, inputCls, selectCls } from '../ui/primitives';

const ASSIGNABLE: Exclude<Role, 'admin'>[] = ['director', 'accountant', 'manager'];

export default function UserModal({ onClose }: { onClose: () => void }) {
  const { t } = usePreferences();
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
    <Modal title={t('Создать пользователя')} onClose={onClose} onSubmit={submit} submitLabel={t('Создать')}>
      <Field label={t('ФИО:')}>
        <input name="name" required autoComplete="off" value={name} onChange={(e) => setName(e.target.value)} placeholder="Кубанычбеков Алмаз" className={inputCls} />
      </Field>
      <Field label={t('Email / Логин:')}>
        <input name="email" required autoComplete="off" type="email" spellCheck={false} value={email} onChange={(e) => setEmail(e.target.value)} placeholder="almaz@agent-edu.kg" className={inputCls} />
      </Field>
      <Field label={t('Телефон:')}>
        <input name="phone" autoComplete="off" type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+996 555 00-00-00" className={inputCls} />
      </Field>
      <Field label={t('Пароль (минимум 8 символов):')}>
        <input name="password" type="password" required autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} className={inputCls} />
      </Field>
      <Field label={t('Роль:')}>
        <select name="role" autoComplete="off" value={role} onChange={(e) => setRole(e.target.value as Role)} className={selectCls}>
          {ASSIGNABLE.map((r) => (
            <option key={r} value={r}>
              {t(ROLE_LABELS[r])}
            </option>
          ))}
        </select>
      </Field>
    </Modal>
  );
}
