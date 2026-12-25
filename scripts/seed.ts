import 'dotenv/config';
import { randomBytes } from 'node:crypto';
import { sql } from 'drizzle-orm';
import { DEFAULT_PERMISSIONS } from '@/lib/constants';
import { hashPassword } from '@/server/auth/password';
import {
  accounts,
  auditLog,
  closeDb,
  employees,
  expenses,
  getDb,
  ledgerEntries,
  principalTransactions,
  principalAllocations,
  settings,
  studentPayments,
  students,
  users,
  type Tx,
} from '@/server/db';

/**
 * Demo data from the original prototype (amounts in minor units, x100).
 *   pnpm db:seed             fills an empty database
 *   pnpm db:seed --reset     wipes ALL data first, then fills it again
 */
async function main() {
  const db = getDb();
  const reset = process.argv.includes('--reset');

  if (process.env.NODE_ENV === 'production' && reset) {
    throw new Error('Refusing to --reset a production database.');
  }

  const [existing] = await db.select({ id: users.id }).from(users).limit(1);
  if (existing && !reset) {
    console.log('Database already has users. Use `pnpm db:seed --reset` to wipe and reseed.');
    return;
  }

  const fixed = process.env.SEED_PASSWORD?.trim();
  const demoUsers = [
    { name: 'Азамат Жумабеков', role: 'admin', email: 'admin@agent-edu.kg', phone: '+996 550 11-22-33' },
    { name: 'Мусаев Бахтияр (ИП)', role: 'director', email: 'director@agent-edu.kg', phone: '+996 555 99-88-77' },
    { name: 'Айгуль Садыкова', role: 'accountant', email: 'buh@agent-edu.kg', phone: '+996 700 44-55-66' },
    { name: 'Чынгыз Осмонов', role: 'manager', email: 'manager@agent-edu.kg', phone: '+996 772 33-22-11' },
  ] as const;
  const credentials = demoUsers.map((u) => ({ ...u, password: fixed || randomBytes(9).toString('base64url') }));

  await db.transaction(async (tx: Tx) => {
    if (reset) {
      await tx.execute(
        sql.raw(
          'TRUNCATE sessions, audit_log, tax_payments, ledger_entries, expenses, employees, principal_transactions, student_payments, students, accounts, settings, users RESTART IDENTITY CASCADE',
        ),
      );
    }

    await tx.insert(settings).values({
      id: 1,
      firmSfBps: 225,
      standardDeductionMinor: 65000,
      agentTaxBps: 400,
      currencyRateE4: 10822,
      agentName: 'ИП Мусаев Бахтияр Амантурович',
      agentShort: 'ИП Мусаев Б.А.',
      agentInn: '21908199100124',
      principalName: 'ООО «Образовательные Технологии»',
      contractNo: 'ОБР-2026/01',
      permissions: DEFAULT_PERMISSIONS,
    });

    const hashes = await Promise.all(credentials.map((c) => hashPassword(c.password)));
    const insertedUsers = await tx
      .insert(users)
      .values(credentials.map((c, i) => ({ name: c.name, role: c.role, email: c.email, phone: c.phone, passwordHash: hashes[i] })))
      .returning({ id: users.id, role: users.role, name: users.name });
    const admin = insertedUsers.find((u) => u.role === 'admin')!;
    const director = insertedUsers.find((u) => u.role === 'director')!;

    const [demirKgs, demirRub, cash] = await tx
      .insert(accounts)
      .values([
        { name: 'Демир Банк (Основной KGS)', type: 'bank', currency: 'KGS', balanceMinor: 14_500_000 },
        { name: 'Демир Банк (Валютный RUB)', type: 'bank', currency: 'RUB', balanceMinor: 2_500_000 },
        { name: 'Касса наличная (Сом)', type: 'cash', currency: 'KGS', balanceMinor: 1_850_000 },
      ])
      .returning({ id: accounts.id });
    void demirRub;
    void cash;

    const [s1, s2] = await tx
      .insert(students)
      .values([
        { name: 'Исаев Данияр', phone: '+996 555 010203', course: 'Fullstack Разработка', rubCostMinor: 4_000_000, kgsCostMinor: 4_328_800, date: '2026-10-05' },
        { name: 'Алиева Мээрим', phone: '+996 700 889900', course: 'UX/UI Дизайн', rubCostMinor: 4_000_000, kgsCostMinor: 4_328_800, date: '2026-10-10' },
        { name: 'Смирнов Артем', phone: '+996 770 112233', course: 'Data Science & AI', rubCostMinor: 4_000_000, kgsCostMinor: 4_328_800, date: '2026-10-14' },
      ])
      .returning({ id: students.id });

    await tx.insert(studentPayments).values([
      { studentId: s1.id, date: '2026-10-05', kgsMinor: 4_328_800, rubMinor: 4_000_000, rateE4: 10822, accountId: demirKgs.id },
      { studentId: s2.id, date: '2026-10-10', kgsMinor: 2_000_000, rubMinor: 1_848_087, rateE4: 10822, accountId: demirKgs.id },
    ]);

    const operations = await tx.insert(principalTransactions).values([
      { date: '2026-10-06', type: 'send_to_principal', rubMinor: 4_000_000, rateE4: 10822, kgsMinor: 4_328_800, accountId: demirKgs.id, description: '100% перечисление за обучение в РФ' },
      { date: '2026-10-12', type: 'receive_reward', rubMinor: 2_000_000, rateE4: 10822, kgsMinor: 2_164_400, taxAccruedMinor: 86_576, accountId: demirKgs.id, description: 'Возврат агентского вознаграждения 50%' },
    ]).returning();
    await tx.insert(principalAllocations).values(operations.map(t => ({
      transactionId: t.id, studentId: s1.id, rubMinor: t.rubMinor,
    })));

    await tx.insert(employees).values([
      { name: 'Токтогулов Марат', position: 'Старший куратор курсов', grossMinor: 3_500_000, isPensioner: false, deductionMinor: 65000 },
      { name: 'Власова Елена Павловна', position: 'Академический методист', grossMinor: 2_800_000, isPensioner: true, deductionMinor: 65000 },
    ]);

    await tx.insert(expenses).values([
      { date: '2026-10-07', category: 'СДЭК Доставка документов в РФ', description: 'Накладная СДЭК №14981290 Москва', amountMinor: 165_000, accountCode: '7230', accountId: demirKgs.id },
      { date: '2026-10-06', category: 'Банковская комиссия', description: 'Комиссия Демир Банк за валютный перевод нерезиденту', amountMinor: 80_000, accountCode: '7220', accountId: demirKgs.id },
    ]);

    await tx.insert(ledgerEntries).values([
      { date: '2026-10-05', dt: '1210', kt: '3110', amountMinor: 4_328_800, description: 'Начисление стоимости обучения студенту Исаев Д.', doc: 'Договор №12' },
      { date: '2026-10-05', dt: '1110', kt: '1210', amountMinor: 4_328_800, description: 'Поступление оплаты за обучение от студента', doc: 'Банк выписка' },
      { date: '2026-10-06', dt: '3110', kt: '1110', amountMinor: 4_328_800, description: 'Перечислено 100% средств Принципалу в РФ', doc: 'Платеж №901' },
      { date: '2026-10-12', dt: '1110', kt: '6110', amountMinor: 2_164_400, description: 'Кассовый метод: получено вознаграждение 50%', doc: 'Отчет агента' },
      { date: '2026-10-12', dt: '7210', kt: '3120', amountMinor: 86_576, description: 'Начислен Единый налог 4% от вознаграждения', doc: 'Расчет ЕН' },
    ]);

    await tx.insert(auditLog).values([
      { ts: new Date('2026-10-27T10:15:00+06:00'), userId: admin.id, userName: admin.name, role: 'admin', action: 'CONFIG', entity: 'Настройки', details: 'Установлен спецвычет 650 сом и СФ фирмы 2.25%' },
      { ts: new Date('2026-10-27T11:20:00+06:00'), userId: director.id, userName: director.name, role: 'director', action: 'VIEW', entity: 'Отчеты', details: 'Просмотр финансового дашборда и проводок МСФО' },
    ]);
  });

  console.log('\nDemo users created:\n');
  for (const c of credentials) console.log(`  ${c.role.padEnd(11)} ${c.email.padEnd(24)} ${c.password}`);
  if (!fixed) console.log('\nPasswords are random and shown only once. Set SEED_PASSWORD in .env to choose your own.');
}

main()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(() => closeDb());
