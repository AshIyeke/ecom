import { z } from "zod";

export const NIGERIAN_STATES = [
  "Abia", "Adamawa", "Akwa Ibom", "Anambra", "Bauchi", "Bayelsa", "Benue", "Borno", "Cross River", "Delta", "Ebonyi", "Edo",
  "Ekiti", "Enugu", "FCT Abuja", "Gombe", "Imo", "Jigawa", "Kaduna", "Kano", "Katsina", "Kebbi", "Kogi", "Kwara", "Lagos",
  "Nasarawa", "Niger", "Ogun", "Ondo", "Osun", "Oyo", "Plateau", "Rivers", "Sokoto", "Taraba", "Yobe", "Zamfara",
] as const;

export const DELIVERY_IDS = ["same-day", "next-day", "pickup", "nationwide", "worldwide"] as const;
export const PAYMENT_IDS = ["card", "bank_transfer", "ussd"] as const;

/** 0803 123 4567, 803 123 4567, +234 803 123 4567 → +2348031234567. Other countries kept as typed (with +). */
export function normalisePhone(raw: string): string | null {
  const digits = raw.replace(/[^\d+]/g, "");
  if (/^\+234\d{10}$/.test(digits)) return digits;
  if (/^234\d{10}$/.test(digits)) return `+${digits}`;
  if (/^0\d{10}$/.test(digits)) return `+234${digits.slice(1)}`;
  if (/^[789]\d{9}$/.test(digits)) return `+234${digits}`;
  if (/^\+\d{8,15}$/.test(digits)) return digits;
  return null;
}

const phone = z
  .string()
  .trim()
  .transform((v, ctx) => {
    const n = normalisePhone(v);
    if (!n) ctx.addIssue({ code: "custom", message: "Enter a phone number like 0803 123 4567." });
    return n ?? v;
  });

export const checkoutSchema = z
  .object({
    email: z.string().trim().toLowerCase().email("Enter a full email address, like name@example.com."),
    phone,
    first_name: z.string().trim().min(1, "Enter your first name.").max(60),
    last_name: z.string().trim().min(1, "Enter your last name.").max(60),
    delivery: z.enum(DELIVERY_IDS, { message: "Choose how you want it delivered." }),
    street: z.string().trim().max(160).optional(),
    area: z.string().trim().max(80).optional(),
    state: z.string().trim().max(40).optional(),
    country: z.string().trim().max(60).optional(),
    landmark: z.string().trim().max(160).optional(),
    payment: z.enum(PAYMENT_IDS, { message: "Choose how you want to pay." }),
    marketing: z.boolean().default(false),
    whatsapp_updates: z.boolean().default(false),
    note: z.string().trim().max(300).optional(),
  })
  .superRefine((v, ctx) => {
    if (v.delivery === "pickup") return;
    if (!v.street) ctx.addIssue({ code: "custom", path: ["street"], message: "Enter the house number and street." });
    if (v.delivery === "worldwide") {
      if (!v.country || /^nigeria$/i.test(v.country)) ctx.addIssue({ code: "custom", path: ["country"], message: "Enter the country you're sending to." });
      return;
    }
    if (!v.state) ctx.addIssue({ code: "custom", path: ["state"], message: "Choose a state." });
    if (!v.area) ctx.addIssue({ code: "custom", path: ["area"], message: "Enter the area, like Lekki Phase 1." });
    if ((v.delivery === "same-day" || v.delivery === "next-day") && v.state && v.state !== "Lagos") {
      ctx.addIssue({ code: "custom", path: ["state"], message: "Same-day and next-day delivery are for Lagos. Choose nationwide for other states." });
    }
  });

export type CheckoutInput = z.input<typeof checkoutSchema>;
export type CheckoutData = z.output<typeof checkoutSchema>;

/** Address snapshot stored on the order. */
export function addressSnapshot(d: CheckoutData) {
  if (d.delivery === "pickup") return null;
  return {
    name: `${d.first_name} ${d.last_name}`,
    phone: d.phone,
    street: d.street,
    area: d.area ?? null,
    state: d.delivery === "worldwide" ? null : d.state,
    country: d.delivery === "worldwide" ? d.country : "Nigeria",
    landmark: d.landmark || null,
    zone: d.delivery,
  };
}
