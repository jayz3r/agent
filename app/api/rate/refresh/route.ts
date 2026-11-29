import { requireAuth } from '@/server/auth/guard';
import { route } from '@/server/http';
import { refreshRate } from '@/server/services/settings';

export const POST = route(async () => {
  const auth = await requireAuth();
  return refreshRate(auth);
});
