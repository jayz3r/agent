import { requireAuth } from '@/server/auth/guard';
import { parseBody, route } from '@/server/http';
import { permissionsSchema } from '@/server/schemas';
import { savePermissions } from '@/server/services/settings';

export const PUT = route(async (req) => {
  const auth = await requireAuth();
  await savePermissions(auth, await parseBody(req, permissionsSchema));
});
