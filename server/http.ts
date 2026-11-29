import { z, ZodError, type ZodType } from 'zod';

export class HttpError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}

// Russian messages for zod's built-in validation errors (explicit schema messages still win).
z.config({
  customError: (iss) => {
    switch (iss.code) {
      case 'invalid_type':
        return 'Неверный тип значения';
      case 'too_small':
        return 'Значение слишком маленькое или пустое';
      case 'too_big':
        return 'Значение слишком большое';
      case 'invalid_format':
      case 'invalid_value':
        return 'Недопустимое значение';
      default:
        return undefined;
    }
  },
});

/**
 * CSRF guard for cookie auth. Browsers always send `Origin` on cross-site POST/PUT/DELETE,
 * so a mismatching Origin is rejected. Non-browser clients (curl, scripts) send none and
 * cannot be used for CSRF. Cookies are also SameSite=Lax.
 */
function assertSameOrigin(req: Request) {
  if (req.method === 'GET' || req.method === 'HEAD' || req.method === 'OPTIONS') return;
  const origin = req.headers.get('origin');
  if (!origin) return;
  const host = req.headers.get('x-forwarded-host') ?? req.headers.get('host');
  let originHost = '';
  try {
    originHost = new URL(origin).host;
  } catch {
    /* invalid Origin falls through to the rejection below */
  }
  if (originHost !== host) throw new HttpError(403, 'Запрос с чужого источника отклонён');
}

export async function parseBody<T>(req: Request, schema: ZodType<T>): Promise<T> {
  let raw: unknown;
  try {
    raw = await req.json();
  } catch {
    throw new HttpError(400, 'Некорректный JSON в теле запроса');
  }
  return schema.parse(raw);
}

function errorResponse(e: unknown): Response {
  if (e instanceof HttpError) return Response.json({ error: e.message }, { status: e.status });
  if (e instanceof ZodError) {
    const issue = e.issues[0];
    const field = issue?.path.join('.');
    const message = field ? `Проверьте поле «${field}»: ${issue.message}` : (issue?.message ?? 'Некорректные данные');
    return Response.json({ error: message }, { status: 400 });
  }
  console.error('[api] unhandled error', e);
  return Response.json({ error: 'Внутренняя ошибка сервера' }, { status: 500 });
}

async function respond(run: () => Promise<unknown>): Promise<Response> {
  try {
    const out = await run();
    return out instanceof Response ? out : Response.json(out ?? { ok: true });
  } catch (e) {
    return errorResponse(e);
  }
}

/** Route handler without URL params. */
export function route(handler: (req: Request) => Promise<unknown>) {
  return (req: Request) =>
    respond(async () => {
      assertSameOrigin(req);
      return handler(req);
    });
}

/** Route handler for /something/[id]. */
export function routeWithId(handler: (req: Request, id: string) => Promise<unknown>) {
  return (req: Request, ctx: { params: Promise<{ id: string }> }) =>
    respond(async () => {
      assertSameOrigin(req);
      const { id } = await ctx.params;
      if (!z.uuid().safeParse(id).success) throw new HttpError(400, 'Некорректный идентификатор');
      return handler(req, id);
    });
}
