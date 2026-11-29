import { requireAuth } from '@/server/auth/guard';
import { routeWithId } from '@/server/http';
import { deleteEmployee } from '@/server/services/payroll';

export const DELETE = routeWithId(async (_req, id) => {
  const auth = await requireAuth();
  await deleteEmployee(auth, id);
});
