import { eq, sql } from 'drizzle-orm';
import type { z } from 'zod';
import { accountCode } from '@/lib/calc';
import { fmtInt } from '@/lib/format';
import { audit } from '../audit';
import { requirePerm, type Auth } from '../auth/guard';
import { getDb, principalTransactions, taxPayments } from '../db';
import { getSettings } from '../db/queries';
import { HttpError } from '../http';
import { mulBps, rateToE4, rubToKgs, toMajor, toMinor } from '../money';
import type { payTaxSchema, transferSchema } from '../schemas';
import { getAccount, moveMoney, postLedger, requireKgsAccount, type NewEntry } from './ledger';
import { today } from '../time';

const actor = (a: Auth) => ({ id: a.user.id, name: a.user.name, role: a.user.role });

export async function transferPrincipal(auth: Auth, input: z.infer<typeof transferSchema>) {
  requirePerm(auth, 'principal', 'взаиморасчёты с Принципалом');
  return getDb().transaction(async (tx) => {
    const s = await getSettings(tx);
    const acc = await getAccount(tx, input.accountId);
    const send = input.kind === 'send_to_principal';

    const rubMinor = toMinor(input.rub);
    const rateE4 = rateToE4(input.rate);
    if (rateE4 <= 0) throw new HttpError(422, 'Укажите курс');
    const kgsMinor = rubToKgs(rubMinor, rateE4);

    // A RUB account moves by the ruble amount, a KGS account by the som amount.
    const amountOnAccount = acc.currency === 'RUB' ? rubMinor : kgsMinor;
    await moveMoney(tx, acc.id, send ? -amountOnAccount : amountOnAccount);

    const code = accountCode(acc.type);
    const taxMinor = send ? 0 : mulBps(kgsMinor, s.agentTaxBps);
    const description = input.desc || (send ? '100% перечисление за обучение в РФ' : 'Возврат агентского вознаграждения 50%');

    const [row] = await tx
      .insert(principalTransactions)
      .values({
        date: today(),
        type: input.kind,
        rubMinor,
        rateE4,
        kgsMinor,
        taxAccruedMinor: taxMinor,
        accountId: acc.id,
        description,
      })
      .returning();

    const entries: NewEntry[] = send
      ? [{ dt: '3110', kt: code, amountMinor: kgsMinor, description: 'Перечислено 100% средств Принципалу в РФ', doc: 'Платеж' }]
      : [
          { dt: code, kt: '6110', amountMinor: kgsMinor, description: 'Кассовый метод: получено вознаграждение 50%', doc: 'Отчет агента' },
          { dt: '7210', kt: '3120', amountMinor: taxMinor, description: `Начислен Единый налог ${s.agentTaxBps / 100}% от вознаграждения`, doc: 'Расчет ЕН' },
        ];
    await postLedger(tx, entries);
    await audit(
      tx,
      actor(auth),
      send ? 'TRANSFER' : 'REWARD',
      'Принципал',
      `${description}: ${fmtInt(input.rub)} RUB (${fmtInt(toMajor(kgsMinor))} сом)`,
    );
    return { id: row.id };
  });
}

export async function payTaxes(auth: Auth, input: z.infer<typeof payTaxSchema>) {
  requirePerm(auth, 'taxes', 'уплата налога');
  return getDb().transaction(async (tx) => {
    // Lock the settings row: it works as a mutex, so two parallel requests cannot pay the same tax twice.
    await getSettings(tx, true);
    const [{ accrued }] = await tx
      .select({ accrued: sql<number>`coalesce(sum(${principalTransactions.taxAccruedMinor}), 0)::float8` })
      .from(principalTransactions)
      .where(eq(principalTransactions.type, 'receive_reward'));
    const [{ paid }] = await tx
      .select({ paid: sql<number>`coalesce(sum(${taxPayments.amountMinor}), 0)::float8` })
      .from(taxPayments);
    const due = accrued - paid;
    if (!(due > 0)) throw new HttpError(422, 'Нет налога к уплате');

    const acc = await getAccount(tx, input.accountId);
    requireKgsAccount(acc);
    await moveMoney(tx, acc.id, -due);
    await tx.insert(taxPayments).values({ date: today(), amountMinor: due, accountId: acc.id });
    await postLedger(tx, [
      { dt: '3120', kt: accountCode(acc.type), amountMinor: due, description: 'Уплата Единого налога в бюджет ГНС КР', doc: 'Платежное поручение' },
    ]);
    await audit(tx, actor(auth), 'TAX', 'Налоги', `Уплачен Единый налог ${fmtInt(toMajor(due))} сом`);
    return { paid: toMajor(due) };
  });
}
