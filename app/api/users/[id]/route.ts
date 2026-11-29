import { requireAuth } from '@/server/auth/guard';
import { routeWithId } from '@/server/http';
import { deleteUser } from '@/server/services/users';

export const DELETE = routeWithId(async (_req, id) => {
  const auth = await requireAuth();
  await deleteUser(auth, id);
});
