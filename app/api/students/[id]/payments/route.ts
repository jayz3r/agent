import { requireAuth } from '@/server/auth/guard';
import { parseBody, routeWithId } from '@/server/http';
import { paymentSchema } from '@/server/schemas';
import { recordPayment } from '@/server/services/students';

export const POST = routeWithId(async (req, id) => {
  const auth = await requireAuth();
  await recordPayment(auth, id, await parseBody(req, paymentSchema));
});
