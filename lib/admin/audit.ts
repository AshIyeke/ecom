import "server-only";

import { supabaseAdmin } from "@/lib/supabase/admin";
import type { StaffRole } from "@/lib/auth/guards";

/** Every admin change is written here: who, what, which record, and the before/after. */
export async function audit(
  actor: { id: string; role: StaffRole },
  action: string,
  entity: string,
  entityId: string | null,
  diff?: Record<string, unknown>,
) {
  const { error } = await supabaseAdmin.from("audit_log").insert({
    actor_id: actor.id,
    actor_role: actor.role,
    action,
    entity,
    entity_id: entityId,
    diff: (diff ?? null) as never,
  });
  if (error) console.error("audit", action, error.message);
}
