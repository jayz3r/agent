// Tiny in-memory limiter for the login endpoint: 5 failures per 15 minutes per IP+email.
// It is per server process. With several instances, move this to Redis or the database.
const WINDOW_MS = 15 * 60 * 1000;
const MAX_FAILURES = 5;
const failures = new Map<string, number[]>();

const recent = (key: string) => {
  const now = Date.now();
  const list = (failures.get(key) ?? []).filter((t) => now - t < WINDOW_MS);
  if (list.length) failures.set(key, list);
  else failures.delete(key);
  return list;
};

export const isLocked = (key: string) => recent(key).length >= MAX_FAILURES;
export const recordFailure = (key: string) => failures.set(key, [...recent(key), Date.now()]);
export const clearFailures = (key: string) => failures.delete(key);
