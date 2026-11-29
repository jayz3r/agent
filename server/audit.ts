import type { Role } from '@/lib/types';
import { auditLog, type Executor } from './db';

export interface Actor {
  id: string | null;
  name: string;
  role: Role;
}

/** Writes an audit record. Pass the transaction, so the record commits or rolls back with the operation. */
export async function audit(ex: Executor, actor: Actor, action: string, entity: string, details: string) {
  await ex.insert(auditLog).values({
    userId: actor.id,
    userName: actor.name,
    role: actor.role,
    action,
    entity,
    details,
  });
}
