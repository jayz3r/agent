import { requireAuth } from '@/server/auth/guard';
import { parseBody, route } from '@/server/http';
import { transferSchema } from '@/server/schemas';
import { transferPrincipal } from '@/server/services/principal';

export const POST = route(async (req) => {
  const auth = await requireAuth();
  return transferPrincipal(auth, await parseBody(req, transferSchema));
});
