import { requireAuth } from '@/server/auth/guard';
import { routeWithId } from '@/server/http';
import { deleteStudent } from '@/server/services/students';

export const DELETE = routeWithId(async (_req, id) => {
  const auth = await requireAuth();
  await deleteStudent(auth, id);
});
