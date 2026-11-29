import { and, eq, lt, ne, sql } from 'drizzle-orm';
import type { z } from 'zod';
import { audit } from '../audit';
import { requireDelete, requirePerm, type Auth } from '../auth/guard';
import { DUMMY_HASH, hashPassword, verifyPassword } from '../auth/password';
import { clearFailures, isLocked, recordFailure } from '../auth/ratelimit';
import { endSession, startSession } from '../auth/session';
import { getDb, sessions, users } from '../db';
import { HttpError } from '../http';
import type { changePasswordSchema, newUserSchema } from '../schemas';

const actor = (a: Auth) => ({ id: a.user.id, name: a.user.name, role: a.user.role });

export async function login(email: string, password: string, ip: string) {
  const key = `${ip}|${email}`;
  if (isLocked(key)) throw new HttpError(429, 'Слишком много попыток входа. Попробуйте через 15 минут');

  const db = getDb();
  const [user] = await db.select().from(users).where(eq(users.email, email));
  // Always run a hash comparison, so a missing email takes as long as a wrong password.
  const ok = await verifyPassword(password, user?.passwordHash ?? DUMMY_HASH);
  if (!user || !ok) {
    recordFailure(key);
    throw new HttpError(401, 'Неверный email или пароль');
  }
  clearFailures(key);

  await db.delete(sessions).where(lt(sessions.expiresAt, new Date())); // housekeeping
  await startSession(user.id);
  await audit(db, { id: user.id, name: user.name, role: user.role }, 'LOGIN', 'Сессия', `Вход: ${user.name}`);
}

export async function logout(auth: Auth | null) {
  if (auth) await audit(getDb(), actor(auth), 'LOGOUT', 'Сессия', `Выход: ${auth.user.name}`);
  await endSession();
}

export async function createUser(auth: Auth, input: z.infer<typeof newUserSchema>) {
  requirePerm(auth, 'userManage', 'создание пользователей');
  const passwordHash = await hashPassword(input.password);
  return getDb().transaction(async (tx) => {
    const [exists] = await tx.select({ id: users.id }).from(users).where(eq(users.email, input.email));
    if (exists) throw new HttpError(409, 'Пользователь с таким email уже существует');
    const [user] = await tx
      .insert(users)
      .values({
        name: input.name,
        email: input.email,
        phone: input.phone || '—',
        role: input.role,
        passwordHash,
      })
      .returning();
    await audit(tx, actor(auth), 'CREATE', 'Пользователи', `Создан пользователь ${user.name}`);
    return { id: user.id };
  });
}

export async function deleteUser(auth: Auth, id: string) {
  await requireDelete(auth, `пользователя #${id}`);
  await getDb().transaction(async (tx) => {
    if (id === auth.user.id) throw new HttpError(422, 'Нельзя удалить самого себя');
    const [target] = await tx.select().from(users).where(eq(users.id, id));
    if (!target) throw new HttpError(404, 'Пользователь не найден');
    if (target.role === 'admin') {
      const [{ n }] = await tx
        .select({ n: sql<number>`count(*)::int` })
        .from(users)
        .where(and(eq(users.role, 'admin'), ne(users.id, id)));
      if (n === 0) throw new HttpError(422, 'Нельзя удалить последнего администратора');
    }
    await tx.delete(users).where(eq(users.id, id)); // sessions go away through ON DELETE CASCADE
    await audit(tx, actor(auth), 'DELETE', 'Пользователи', `Удален пользователь ${target.name}`);
  });
}

export async function changePassword(auth: Auth, input: z.infer<typeof changePasswordSchema>) {
  const db = getDb();
  const [user] = await db.select().from(users).where(eq(users.id, auth.user.id));
  if (!user || !(await verifyPassword(input.current, user.passwordHash))) {
    throw new HttpError(403, 'Текущий пароль неверен');
  }
  const passwordHash = await hashPassword(input.next);
  await db.transaction(async (tx) => {
    await tx.update(users).set({ passwordHash }).where(eq(users.id, user.id));
    await tx.delete(sessions).where(eq(sessions.userId, user.id)); // sign out everywhere
    await audit(tx, actor(auth), 'CONFIG', 'Безопасность', `${user.name} сменил пароль`);
  });
  await startSession(user.id); // keep the current browser signed in
}
