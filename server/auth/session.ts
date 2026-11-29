import { createHash, randomBytes } from 'node:crypto';
import { eq } from 'drizzle-orm';
import { cookies } from 'next/headers';
import type { Role } from '@/lib/types';
import { getDb, sessions, users } from '../db';

export const SESSION_COOKIE = 'erp_session';
const TTL_MS = 7 * 24 * 60 * 60 * 1000;

const hashToken = (token: string) => createHash('sha256').update(token).digest('hex');

const cookieOptions = (expires: Date) => ({
  httpOnly: true,
  sameSite: 'lax' as const,
  // Secure in production (HTTPS required); COOKIE_SECURE=false allows a plain-HTTP test deployment.
  secure: process.env.COOKIE_SECURE ? process.env.COOKIE_SECURE !== 'false' : process.env.NODE_ENV === 'production',
  path: '/',
  expires,
});

export interface SessionUser {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: Role;
}

export async function startSession(userId: string): Promise<void> {
  const db = getDb();
  const token = randomBytes(32).toString('base64url');
  const expiresAt = new Date(Date.now() + TTL_MS);
  await db.insert(sessions).values({ tokenHash: hashToken(token), userId, expiresAt });
  (await cookies()).set(SESSION_COOKIE, token, cookieOptions(expiresAt));
}

export async function currentUser(): Promise<SessionUser | null> {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (!token) return null;

  const db = getDb();
  const tokenHash = hashToken(token);
  const [row] = await db
    .select({
      id: users.id,
      name: users.name,
      email: users.email,
      phone: users.phone,
      role: users.role,
      expiresAt: sessions.expiresAt,
    })
    .from(sessions)
    .innerJoin(users, eq(users.id, sessions.userId))
    .where(eq(sessions.tokenHash, tokenHash));
  if (!row) return null;

  const left = row.expiresAt.getTime() - Date.now();
  if (left <= 0) {
    await db.delete(sessions).where(eq(sessions.tokenHash, tokenHash));
    return null;
  }
  // Sliding expiration: renew once less than half of the lifetime is left.
  if (left < TTL_MS / 2) {
    const expiresAt = new Date(Date.now() + TTL_MS);
    await db.update(sessions).set({ expiresAt }).where(eq(sessions.tokenHash, tokenHash));
    jar.set(SESSION_COOKIE, token, cookieOptions(expiresAt));
  }
  const { expiresAt: _ignored, ...user } = row;
  return user;
}

export async function endSession(): Promise<void> {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (token) await getDb().delete(sessions).where(eq(sessions.tokenHash, hashToken(token)));
  jar.delete(SESSION_COOKIE);
}
