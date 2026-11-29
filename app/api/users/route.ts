import { requireAuth } from '@/server/auth/guard';
import { parseBody, route } from '@/server/http';
import { newUserSchema } from '@/server/schemas';
import { createUser } from '@/server/services/users';

export const POST = route(async (req) => {
  const auth = await requireAuth();
  return createUser(auth, await parseBody(req, newUserSchema));
});
