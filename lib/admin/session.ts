import "server-only";

import { cache } from "react";
import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { staffRoleOf, type StaffRole } from "@/lib/auth/guards";

export type Staff = { id: string; email: string; role: StaffRole };

/** For admin pages: the signed-in staff member, or away they go. Cached per request. */
export const getStaff = cache(async (): Promise<Staff> => {
  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  if (!data.user) redirect("/account/sign-in?next=/admin");
  const role = staffRoleOf(data.user);
  if (!role) redirect("/");
  return { id: data.user.id, email: data.user.email ?? "", role };
});

/** Page-level role check: a 404 rather than a hint that the page exists. */
export async function requirePageRole(roles: StaffRole[]): Promise<Staff> {
  const staff = await getStaff();
  if (!roles.includes(staff.role)) notFound();
  return staff;
}
