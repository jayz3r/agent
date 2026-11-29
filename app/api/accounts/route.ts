import { requireAuth } from '@/server/auth/guard';
import { parseBody, route } from '@/server/http';
import { newAccountSchema } from '@/server/schemas';
import { addAccount } from '@/server/services/cash';

export const POST = route(async (req) => {
  const auth = await requireAuth();
  return addAccount(auth, await parseBody(req, newAccountSchema));
});
