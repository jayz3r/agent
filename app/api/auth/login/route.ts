import { parseBody, route } from '@/server/http';
import { loginSchema } from '@/server/schemas';
import { login } from '@/server/services/users';

export const POST = route(async (req) => {
  const { email, password } = await parseBody(req, loginSchema);
  const ip = req.headers.get('x-forwarded-for')?.split(',')[0].trim() ?? 'local';
  await login(email, password, ip);
});
