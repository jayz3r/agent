import type { z } from 'zod';
import { accountCode } from '@/lib/calc';
import { EXPENSE_CATEGORIES } from '@/lib/constants';
import { fmtInt } from '@/lib/format';
import { audit } from '../audit';
import { requirePerm, type Auth } from '../auth/guard';
import { accounts, expenses, getDb } from '../db';
import { toMinor } from '../money';
import type { newAccountSchema, newExpenseSchema } from '../schemas';
import { today } from '../time';
import { getAccount, moveMoney, postLedger, requireKgsAccount } from './ledger';

const actor = (a: Auth) => ({ id: a.user.id, name: a.user.name, role: a.user.role });

export async function addAccount(auth: Auth, input: z.infer<typeof newAccountSchema>) {
  requirePerm(auth, 'accounts', 'добавление счетов');
  return getDb().transaction(async (tx) => {
    const [acc] = await tx
      .insert(accounts)
      .values({ name: input.name, type: input.type, currency: input.currency, balanceMinor: toMinor(input.balance) })
      .returning();
    await audit(tx, actor(auth), 'CREATE', 'Банк', `Открыт счет ${acc.name}`);
    return { id: acc.id };
  });
}

export async function addExpense(auth: Auth, input: z.infer<typeof newExpenseSchema>) {
  requirePerm(auth, 'expenses', 'внесение расходов');
  return getDb().transaction(async (tx) => {
    const acc = await getAccount(tx, input.accountId);
    requireKgsAccount(acc);
    const amountMinor = toMinor(input.amount);
    const code = EXPENSE_CATEGORIES.find((c) => c.value === input.category)?.code ?? '7220';

    await moveMoney(tx, acc.id, -amountMinor);
    const [exp] = await tx
      .insert(expenses)
      .values({
        date: today(),
        category: input.category,
        description: input.desc,
        amountMinor,
        accountCode: code,
        accountId: acc.id,
      })
      .returning();
    await postLedger(tx, [{ dt: code, kt: accountCode(acc.type), amountMinor, description: input.desc, doc: 'Квитанция' }]);
    await audit(tx, actor(auth), 'EXPENSE', 'Расходы', `Списан расход: ${input.desc} (${fmtInt(input.amount)} сом)`);
    return { id: exp.id };
  });
}
