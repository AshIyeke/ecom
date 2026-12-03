import "server-only";

import type { User } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/server";

export type StaffRole = "owner" | "manager" | "fulfilment";

const ALL_STAFF: StaffRole[] = ["owner", "manager", "fulfilment"];

/**
 * Reads the staff role from the user's app_metadata.
 * The legacy "admin" role is treated as "owner" until roles are migrated.
 */
export function staffRoleOf(user: User | null): StaffRole | null {
  const raw = user?.app_metadata?.role ?? user?.app_metadata?.user_role;
  if (raw === "admin") return "owner";
  return ALL_STAFF.includes(raw) ? (raw as StaffRole) : null;
}

/** Returns the signed-in user, or throws if there is none. */
export async function requireUser(): Promise<User> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new Error("Not authenticated");
  return user;
}

/**
 * Throws unless the signed-in user is staff with one of the given roles.
 * Call this at the top of every server action or query that uses the
 * service-role client: the proxy is not the only guard.
 */
export async function requireStaff(
  roles: StaffRole[] = ALL_STAFF,
): Promise<{ user: User; role: StaffRole }> {
  const user = await requireUser();
  const role = staffRoleOf(user);
  if (!role || !roles.includes(role)) {
    throw new Error("Unauthorized: staff access required");
  }
  return { user, role };
}
