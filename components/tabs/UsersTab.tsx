'use client';

import { usePreferences } from '@/components/Preferences';

import { useState } from 'react';
import { Trash, UserPlus } from 'lucide-react';
import { ROLE_LABELS } from '@/lib/constants';
import { useStore } from '@/store/useStore';
import { usePerms } from '@/store/hooks';
import UserModal from '../modals/UserModal';
import { Badge, Btn, DataTable, IconBtn, TabHeader } from '../ui/primitives';

const ROLE_TONE = { admin: 'rose', director: 'purple', accountant: 'blue', manager: 'blue' } as const;

export default function UsersTab() {
  const { t, ky } = usePreferences();
  const users = useStore((s) => s.users);
  const deleteUser = useStore((s) => s.deleteUser);
  const meId = useStore((s) => s.me?.id);
  const perms = usePerms();
  const [open, setOpen] = useState(false);

  return (
    <section className="space-y-4">
      <TabHeader title={t('Пользователи системы')} subtitle={t('Участники организации и их роли')}>
        {perms.userManage && (
          <Btn onClick={() => setOpen(true)}>
            <UserPlus size={16} />
            {t('Создать пользователя')}
          </Btn>
        )}
      </TabHeader>

      <DataTable
        columns={[
          { label: t('ФИО / Логин') },
          { label: t('Роль') },
          { label: 'Email' },
          { label: t('Телефон') },
          { label: t('Действие'), className: 'text-right' },
        ]}
      >
        {users.map((u) => (
          <tr key={u.id} className="hover:bg-slate-50">
            <td className="p-3 font-bold text-slate-900">{u.name}</td>
            <td className="p-3">
              <Badge tone={ROLE_TONE[u.role]}>{t(ROLE_LABELS[u.role])}</Badge>
            </td>
            <td className="p-3 font-mono text-slate-600">{u.email}</td>
            <td className="p-3 font-mono text-slate-600">{u.phone}</td>
            <td className="p-3 text-right">
              {u.id === meId ? <span className="text-slate-500 text-xs">{t('Это вы')}</span> : perms.deleteOp ? (
                <IconBtn onClick={() => { if (window.confirm((ky ? `«${u.name}» жазуусу өчүрүлсүнбү? Бул аракетти артка кайтаруу мүмкүн эмес.` : `Удалить запись «${u.name}»? Это действие нельзя отменить.`))) void deleteUser(u.id); }} aria-label={(ky ? `Өчүрүү — ${u.name}` : `Удалить ${u.name}`)}>
                  <Trash size={16} />
                </IconBtn>
              ) : '—'}
            </td>
          </tr>
        ))}
      </DataTable>

      {open && <UserModal onClose={() => setOpen(false)} />}
    </section>
  );
}
