import type { Metadata } from "next";
import { getProfile } from "@/lib/data/account";
import { DeleteAccount, DetailsForm } from "@/components/account/details-forms";

export const metadata: Metadata = { title: "Your details", robots: { index: false } };

/** Your details (Figma 221:970 / 222:782). Sign-in is by email code only, so the panel shows that one method. */
export default async function DetailsPage() {
  const profile = await getProfile();
  return (
    <div className="flex flex-col gap-8 lg:gap-10">
      <div className="flex flex-col gap-2.5">
        <p className="text-[11px] font-medium tracking-[0.05em] text-caramel uppercase max-lg:hidden">My account · Your details</p>
        <h1 className="text-[30px] leading-tight font-light uppercase lg:text-[48px]">Your details</h1>
        <p className="text-[14px] text-soft lg:text-[15px]">Used on receipts and for your rider. We never share them.</p>
      </div>
      <div className="flex flex-col gap-10 lg:flex-row lg:items-start">
        <div className="min-w-0 lg:max-w-148 lg:flex-1">
          <DetailsForm profile={profile} />
        </div>
        <aside aria-labelledby="sign-in" className="flex flex-col bg-panel p-5 max-lg:-mx-4 max-lg:px-4 lg:w-100 lg:shrink-0 lg:p-8">
          <h2 id="sign-in" className="pb-4 text-[20px] font-light uppercase lg:text-[22px]">How you sign in</h2>
          <div className="flex items-center justify-between gap-4 border-t border-line py-4">
            <div className="flex min-w-0 flex-col gap-1">
              <p className="text-[15px] font-medium">Code by email</p>
              <p className="truncate text-[13px] text-soft">{profile.email}</p>
            </div>
            <span className="text-[13px] text-caramel">On</span>
          </div>
          <p className="border-t border-line pt-4 text-[13px] text-soft">
            Each time you sign in we email a 6-digit code. There is no password to remember or leak.
          </p>
        </aside>
      </div>
      <div className="border-t border-line pt-7">
        <DeleteAccount />
      </div>
    </div>
  );
}
