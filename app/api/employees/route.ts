import { requireAuth } from '@/server/auth/guard';
import { parseBody, route } from '@/server/http';
import { newEmployeeSchema } from '@/server/schemas';
import { addEmployee } from '@/server/services/payroll';

export const POST = route(async (req) => {
  const auth = await requireAuth();
  return addEmployee(auth, await parseBody(req, newEmployeeSchema));
});
