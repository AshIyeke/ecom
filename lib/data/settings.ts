import "server-only";

import { unstable_cache } from "next/cache";
import { supabasePublic } from "@/lib/supabase/public";

export type DeliveryMethod = {
  id: "same-day" | "next-day" | "pickup" | "nationwide" | "worldwide";
  name: string;
  fee_ngn?: number;
  fee_from_ngn?: number;
  window?: string;
  zone?: string;
  where?: string;
  days?: string;
  duties?: string;
  note?: string;
};

export type ShopSettings = {
  store: { name: string; currency: string; city: string; not_affiliated_line: string };
  vat: { rate: number; prices_include_vat: boolean };
  shelves: { id: string; name: string }[];
  price_bands: { id: string; label: string; min?: number; max?: number }[];
  layering: { rule: string; discount: number; sold_out_rule: string };
  discovery_credit: { rule: string; window_days: number };
  samples: { free_per_order: number; size_ml: number; from: string; paid_sample_ngn: number };
  gifting: { gift_wrap_ngn: number; message_max_chars: number; hide_prices_option: boolean; tell_recipient_option: boolean };
  gift_cards: { amounts_ngn: number[]; custom_min_ngn: number; custom_max_ngn: number; valid_months: number; designs: string[] };
  delivery: { same_day_cutoff: string; methods: DeliveryMethod[]; free_delivery_threshold: number | null };
  payments: { methods: string[]; bank_transfer_hold_minutes: number; provider: string | null; pay_on_delivery: boolean };
  returns: {
    window_days: number;
    condition: string;
    damage_report_hours: number;
    methods: { id: "atelier" | "rider_pickup"; fee_ngn: number }[];
    refund_to: string[];
    drop_off_days: number;
    refund_working_days: number;
    delivery_fee_refunded: boolean;
  };
  orders: { number_format: string; statuses: string[]; cancel_rule: string; low_stock_under: number };
  loyalty: { enabled: boolean };
  atelier: {
    address: string;
    hours: { mon_fri: string; sat: string; sun: string };
    whatsapp?: string | null;
    email?: string | null;
    instagram?: string | null;
    consultation: { minutes: number; fee_ngn: number; credited_to_purchase: boolean };
    engraving: { fee_ngn: number; max_letters: number };
  };
  finder: { questions: { id: string; text: string; options: string[]; multi?: boolean }[] };
  newsletter: { frequency: string };
  sign_in: { code_minutes: number; tries: number };
  maintenance: { enabled: boolean; message: string };
};

/** All public shop settings, cached for a minute and revalidated on admin edits (tag 'settings'). */
export const getSettings = unstable_cache(
  async (): Promise<ShopSettings> => {
    const { data, error } = await supabasePublic.from("settings").select("key, value");
    if (error) throw new Error(`settings: ${error.message}`);
    return Object.fromEntries((data ?? []).map((r) => [r.key, r.value])) as unknown as ShopSettings;
  },
  ["settings"],
  { revalidate: 60, tags: ["settings"] },
);

export const getContentBlock = unstable_cache(
  async <T = unknown>(key: string): Promise<T | null> => {
    const { data } = await supabasePublic.from("content_blocks").select("value").eq("key", key).maybeSingle();
    return (data?.value as T) ?? null;
  },
  ["content-block"],
  { revalidate: 300, tags: ["content"] },
);
