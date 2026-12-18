import { DEFAULT_PERMISSIONS } from '@/lib/constants';
import { hashPassword } from '@/server/auth/password';
import { getDb, closeDb, settings, users } from '@/server/db';

async function bootstrap() {
  const db = getDb();
  await db.transaction(async (tx) => {
    if ((await tx.select({ id: users.id }).from(users).limit(1)).length) return;
    const password = process.env.INITIAL_ADMIN_PASSWORD;
    if (!password || password.length < 16) throw new Error('Set INITIAL_ADMIN_PASSWORD before first launch');
    await tx.insert(settings).values({
      id: 1, firmSfBps: 225, standardDeductionMinor: 65000, agentTaxBps: 400,
      currencyRateE4: 10822, agentName: 'Агент', agentShort: 'Агент',
      agentInn: '—', principalName: 'Принципал', contractNo: '—',
      permissions: DEFAULT_PERMISSIONS,
    }).onConflictDoNothing();
    await tx.insert(users).values({
      name: 'Администратор', role: 'admin', email: 'admin@agent-edu.kg',
      phone: '', passwordHash: await hashPassword(password),
    });
  });
}

bootstrap().finally(closeDb);
