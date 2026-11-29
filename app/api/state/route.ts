import { requireAuth } from '@/server/auth/guard';
import { route } from '@/server/http';
import { buildState } from '@/server/services/state';

export const dynamic = 'force-dynamic';

export const GET = route(async () => {
  const auth = await requireAuth();
  return buildState(auth);
});
