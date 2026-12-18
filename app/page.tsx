import { cookies } from 'next/headers';
import { SESSION_COOKIE } from '@/server/auth/session';
import AppShell from '@/components/AppShell';

export default async function Page() {
  // Only a hint for first paint. The API still verifies the session and permissions.
  return <AppShell hasSession={(await cookies()).has(SESSION_COOKIE)} />;
}
