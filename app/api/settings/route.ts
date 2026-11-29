import { requireAuth } from '@/server/auth/guard';
import { parseBody, route } from '@/server/http';
import { settingsSchema } from '@/server/schemas';
import { updateSettings } from '@/server/services/settings';

export const PUT = route(async (req) => {
  const auth = await requireAuth();
  await updateSettings(auth, await parseBody(req, settingsSchema));
});
