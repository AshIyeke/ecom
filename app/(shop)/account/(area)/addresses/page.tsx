import type { Metadata } from "next";
import { getAddresses } from "@/lib/data/account";
import { AddressList } from "@/components/account/address-list";

export const metadata: Metadata = { title: "Addresses", robots: { index: false } };

/** Your addresses (Figma 221:684 / 222:723). */
export default async function AddressesPage() {
  const addresses = await getAddresses();
  return (
    <div className="flex flex-col gap-6 lg:gap-10">
      <div className="flex flex-col gap-2.5">
        <p className="text-[11px] font-medium tracking-[0.05em] text-caramel uppercase max-lg:hidden">My account · Addresses</p>
        <h1 className="text-[30px] leading-tight font-light uppercase lg:text-[48px]">Your addresses</h1>
        <p className="text-[14px] text-soft lg:text-[15px]">Saved for faster checkout. Riders read the landmark, so a clear one gets your bag to you first time.</p>
      </div>
      <AddressList addresses={addresses} />
    </div>
  );
}
