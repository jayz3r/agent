import { requireAuth } from '@/server/auth/guard';
import { parseBody, route } from '@/server/http';
import { allocationSchema, transferSchema } from '@/server/schemas';
import { allocatePrincipal, transferPrincipal } from '@/server/services/principal';

export const PUT = route(async (req) => {
  const auth = await requireAuth();
  await allocatePrincipal(auth, await parseBody(req, allocationSchema));
});

export const POST = route(async (req) => {
  const auth = await requireAuth();
  return transferPrincipal(auth, await parseBody(req, transferSchema));
});
