"use server";

import { after } from "next/server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireUser } from "@/lib/auth/guards";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { KIND_LABEL, PHOTO_KINDS, type ReturnKind } from "@/lib/domain/returns";
import { processOutbox } from "@/lib/notify/send";

export type ReturnFormState = { status: "idle" | "error"; message?: string; fieldErrors?: Record<string, string> };

const MAX_PHOTOS = 3;
const MAX_PHOTO_BYTES = 1.5 * 1024 * 1024; // after in-browser resizing
const PHOTO_TYPES = ["image/jpeg", "image/png", "image/webp"];

const schema = z.object({
  order: z.string().regex(/^OO-\d{4,7}$/i),
  kind: z.enum(Object.keys(KIND_LABEL) as [ReturnKind, ...ReturnKind[]], { message: "Tell us why it's coming back." }),
  detail: z.string().trim().max(1000, "Keep it under 1,000 characters.").optional(),
  condition: z.enum(["unopened", "opened", "damaged"], { message: "Tell us if the bottle is still sealed." }),
  method: z.enum(["atelier", "rider_pickup"], { message: "Choose how it comes back." }),
  refundTo: z.enum(["original_method", "store_credit"], { message: "Choose where the money goes." }),
});

export async function requestReturn(_: ReturnFormState, form: FormData): Promise<ReturnFormState> {
  const user = await requireUser();
  const parsed = schema.safeParse({
    order: form.get("order"),
    kind: form.get("kind") ?? undefined,
    detail: form.get("detail") ?? undefined,
    condition: form.get("condition") ?? undefined,
    method: form.get("method") ?? undefined,
    refundTo: form.get("refundTo") ?? undefined,
  });
  const fe: Record<string, string> = {};
  if (!parsed.success) for (const i of parsed.error.issues) fe[String(i.path[0])] ??= i.message;

  const lines = form
    .getAll("line")
    .map(String)
    .filter((id) => z.string().uuid().safeParse(id).success)
    .map((id) => ({ order_line_id: id, qty: Math.max(1, Number(form.get(`qty_${id}`)) || 1) }));
  if (!lines.length) fe.lines = "Choose at least one item.";

  const photos = form.getAll("photos").filter((f): f is File => f instanceof File && f.size > 0);
  if (photos.length > MAX_PHOTOS) fe.photos = `Up to ${MAX_PHOTOS} photos.`;
  else if (photos.some((p) => !PHOTO_TYPES.includes(p.type) || p.size > MAX_PHOTO_BYTES)) fe.photos = "Photos must be JPG, PNG or WebP.";
  if (parsed.success && PHOTO_KINDS.includes(parsed.data.kind) && photos.length === 0) fe.photos = "Add a photo of the bottle and box so we can see what happened.";
  if (parsed.success && parsed.data.kind === "change_of_mind" && parsed.data.condition !== "unopened") {
    fe.condition = "Change-of-mind returns need the bottle sealed. If something is wrong with it, choose that reason instead.";
  }
  if (Object.keys(fe).length || !parsed.success) return { status: "error", fieldErrors: fe, message: "Check the highlighted answers." };
  const d = parsed.data;

  // Ownership through RLS first; request_return checks again.
  const supabase = await createClient();
  const { data: order } = await supabase.from("orders").select("id").eq("number", d.order.toUpperCase()).eq("user_id", user.id).maybeSingle();
  if (!order) return { status: "error", message: "We can't find that order on your account." };

  const { data: rt, error } = await supabaseAdmin.rpc("request_return", {
    p_order_id: order.id,
    p_user_id: user.id,
    p_lines: lines,
    p_kind: d.kind,
    p_reason: KIND_LABEL[d.kind],
    p_detail: d.detail ?? "",
    p_condition: d.condition,
    p_method: d.method,
    p_refund_to: d.refundTo,
  });
  if (error || !rt) {
    if (error?.code === "P0001" || error?.code === "P0002") return { status: "error", message: `${error.message}.` };
    console.error("request_return", error);
    return { status: "error", message: "We couldn't send that just now. Try again, or contact us with your order number." };
  }

  for (const [i, file] of photos.entries()) {
    const path = `${rt.id}/${i + 1}.${file.type === "image/png" ? "png" : file.type === "image/webp" ? "webp" : "jpg"}`;
    const { error: upErr } = await supabaseAdmin.storage.from("return-photos").upload(path, file, { contentType: file.type, upsert: true });
    if (upErr) console.error("return photo", upErr.message);
    else await supabaseAdmin.from("return_photos").insert({ return_id: rt.id, storage_path: path });
  }

  after(() => processOutbox().catch((e) => console.error("outbox", e)));
  revalidatePath("/account/orders");
  revalidatePath("/account/returns");
  redirect(`/account/returns/${rt.number}?sent=1`);
}
