import { requireAuth } from '@/server/auth/guard';
import { route } from '@/server/http';
import { logout } from '@/server/services/users';

export const POST = route(async () => {
  const auth = await requireAuth().catch(() => null); // logging out twice is fine
  await logout(auth);
});
