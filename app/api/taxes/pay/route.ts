import { requireAuth } from '@/server/auth/guard';
import { parseBody, route } from '@/server/http';
import { payTaxSchema } from '@/server/schemas';
import { payTaxes } from '@/server/services/principal';

export const POST = route(async (req) => {
  const auth = await requireAuth();
  return payTaxes(auth, await parseBody(req, payTaxSchema));
});
