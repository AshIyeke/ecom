import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { requirePageRole } from "@/lib/admin/session";
import { getSettings } from "@/lib/data/settings";
import { clock } from "@/lib/format";
import { NewOrderForm, type MethodChoice } from "@/components/admin/new-order-form";

export const metadata = { title: "New order" };

const LAGOS = "Africa/Lagos";

/** Admin · New order (Figma 425:417): orders taken on WhatsApp, by phone or in person. */
export default async function NewOrderPage() {
  await requirePageRole(["owner", "manager"]);
  const settings = await getSettings();
  const cut = settings.delivery.same_day_cutoff;
  const now = new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit", hourCycle: "h23", timeZone: LAGOS }).format(new Date());
  const methods: MethodChoice[] = settings.delivery.methods
    .filter((m) => m.id !== "worldwide")
    .map((m) => ({
      id: m.id as MethodChoice["id"],
      name: m.id === "same-day" ? "Same-day in Lagos" : m.id === "next-day" ? "Next-day in Lagos" : m.id === "pickup" ? "Collect from the atelier" : m.name,
      note:
        m.id === "same-day" && cut
          ? now < cut ? `Ordered at ${now}, so it makes the ${clock(cut)} run` : `After the ${clock(cut)} cut-off, so it goes tomorrow`
          : m.days ?? m.window ?? m.where ?? null,
      fee: m.fee_ngn ?? m.fee_from_ngn ?? 0,
    }));

  return (
    <div className="flex flex-col">
      <Link href="/admin/orders" className="flex min-h-8 items-center gap-1.5 self-start text-[13px] text-soft hover:text-ink">
        <ArrowLeft className="size-4" strokeWidth={1.5} aria-hidden />
        Orders
      </Link>
      <h1 className="mt-2 text-[32px] leading-tight font-light lg:text-[44px]">New order</h1>
      <p className="mt-2 text-[14px] text-soft">For orders taken on WhatsApp, by phone or in person. It joins the same queue as shop orders.</p>
      <NewOrderForm
        methods={methods}
        wrapFee={settings.gifting.gift_wrap_ngn}
        holdMinutes={settings.payments.bank_transfer_hold_minutes}
      />
    </div>
  );
}
