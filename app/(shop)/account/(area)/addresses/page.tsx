import type { Metadata } from "next";
import { getAddresses } from "@/lib/data/account";
import { AddressList } from "@/components/account/address-list";

export const metadata: Metadata = { title: "Addresses", robots: { index: false } };

export default async function AddressesPage() {
  const addresses = await getAddresses();
  return (
    <>
      <h1 className="text-h2">Addresses</h1>
      <p className="mt-2 mb-8 text-body text-soft">Your default address fills in at checkout. Add a landmark so riders find you first time.</p>
      <AddressList addresses={addresses} />
    </>
  );
}
