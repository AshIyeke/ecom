import "server-only";

import { createHmac, timingSafeEqual } from "node:crypto";

const API = "https://api.paystack.co";

function secret() {
  const key = process.env.PAYSTACK_SECRET_KEY;
  if (!key) throw new Error("PAYSTACK_SECRET_KEY is not set");
  return key;
}

async function call<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${API}${path}`, {
    ...init,
    headers: { Authorization: `Bearer ${secret()}`, "Content-Type": "application/json", ...(init?.headers ?? {}) },
    cache: "no-store",
  });
  const body = (await res.json().catch(() => ({}))) as { status?: boolean; message?: string; data?: T };
  if (!res.ok || !body.status) throw new Error(`Paystack ${path}: ${body.message ?? res.status}`);
  return body.data as T;
}

export type Channel = "card" | "bank_transfer" | "ussd";

/** Hosted checkout for card and USSD (and bank transfer as a fallback). Amount in naira. */
export async function initializeTransaction(input: {
  email: string;
  amountNgn: number;
  reference: string;
  callbackUrl: string;
  channels: Channel[];
  metadata: Record<string, unknown>;
}) {
  return call<{ authorization_url: string; access_code: string; reference: string }>("/transaction/initialize", {
    method: "POST",
    body: JSON.stringify({
      email: input.email,
      amount: input.amountNgn * 100,
      currency: "NGN",
      reference: input.reference,
      callback_url: input.callbackUrl,
      channels: input.channels,
      metadata: input.metadata,
    }),
  });
}

export type TransferAccount = {
  bank: string;
  accountName: string;
  accountNumber: string;
  expiresAt: string;
  displayText?: string;
};

/** One-time account number for a bank transfer, valid until expiresAt. */
export async function createTransferCharge(input: {
  email: string;
  amountNgn: number;
  reference: string;
  expiresAt: Date;
  metadata: Record<string, unknown>;
}): Promise<TransferAccount> {
  const data = await call<{
    status: string;
    display_text?: string;
    account_name: string;
    account_number: string;
    bank: { name: string };
    account_expires_at: string;
  }>("/charge", {
    method: "POST",
    body: JSON.stringify({
      email: input.email,
      amount: input.amountNgn * 100,
      reference: input.reference,
      bank_transfer: { account_expires_at: input.expiresAt.toISOString() },
      metadata: input.metadata,
    }),
  });
  return {
    bank: data.bank?.name,
    accountName: data.account_name,
    accountNumber: data.account_number,
    expiresAt: data.account_expires_at ?? input.expiresAt.toISOString(),
    displayText: data.display_text,
  };
}

export type VerifiedTransaction = {
  status: "success" | "failed" | "abandoned" | "ongoing" | "pending" | "reversed" | string;
  reference: string;
  amount: number; // kobo
  currency: string;
  channel: string;
  paid_at: string | null;
};

export async function verifyTransaction(reference: string) {
  return call<VerifiedTransaction>(`/transaction/verify/${encodeURIComponent(reference)}`);
}

export async function refundTransaction(reference: string, amountNgn?: number) {
  return call<{ id: number; status: string }>("/refund", {
    method: "POST",
    body: JSON.stringify({ transaction: reference, ...(amountNgn ? { amount: amountNgn * 100 } : {}) }),
  });
}

/** Paystack signs the raw body with HMAC-SHA512 using the secret key. */
export function verifyWebhookSignature(rawBody: string, signature: string | null): boolean {
  if (!signature) return false;
  const expected = createHmac("sha512", secret()).update(rawBody).digest("hex");
  const a = Buffer.from(expected);
  const b = Buffer.from(signature);
  return a.length === b.length && timingSafeEqual(a, b);
}
