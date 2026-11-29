import { useStore } from './useStore';

/** The signed-in user. Components using it render only after login (see AppShell). */
export const useActiveUser = () => useStore((s) => s.me)!;

/** Permissions of the signed-in user's role (stable reference). */
export const usePerms = () => useStore((s) => s.permissions[s.me?.role ?? 'manager']);

/** Dashboard totals, calculated by the server. */
export const useSummary = () => useStore((s) => s.summary);
