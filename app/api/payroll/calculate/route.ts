import { requireAuth } from '@/server/auth/guard';
import { route } from '@/server/http';
import { calculatePayroll } from '@/server/services/payroll';

export const POST = route(async () => {
  const auth = await requireAuth();
  return calculatePayroll(auth);
});
