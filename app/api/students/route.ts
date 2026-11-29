import { requireAuth } from '@/server/auth/guard';
import { parseBody, route } from '@/server/http';
import { newStudentSchema } from '@/server/schemas';
import { addStudent } from '@/server/services/students';

export const POST = route(async (req) => {
  const auth = await requireAuth();
  return addStudent(auth, await parseBody(req, newStudentSchema));
});
