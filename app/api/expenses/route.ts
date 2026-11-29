import { requireAuth } from '@/server/auth/guard';
import { parseBody, route } from '@/server/http';
import { newExpenseSchema } from '@/server/schemas';
import { addExpense } from '@/server/services/cash';

export const POST = route(async (req) => {
  const auth = await requireAuth();
  return addExpense(auth, await parseBody(req, newExpenseSchema));
});
