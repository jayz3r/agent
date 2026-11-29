import { requireAuth } from '@/server/auth/guard';
import { parseBody, route } from '@/server/http';
import { changePasswordSchema } from '@/server/schemas';
import { changePassword } from '@/server/services/users';

export const PUT = route(async (req) => {
  const auth = await requireAuth();
  await changePassword(auth, await parseBody(req, changePasswordSchema));
});
