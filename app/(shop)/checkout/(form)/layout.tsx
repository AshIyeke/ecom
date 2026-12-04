import Link from "next/link";
import { Logo } from "@/components/layout/logo";

/** Checkout frame (Figma 197:431 / 198:434): Back to bag · wordmark · Secure checkout. No shop header or footer. */
export default function CheckoutLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <header className="flex items-center justify-between border-b border-line p-4 lg:px-12 lg:py-6">
        <div className="w-16 lg:w-60">
          <Link href="/bag" className="text-[11px] font-medium tracking-[0.04em] uppercase underline underline-offset-2 lg:text-[12px]">
            <span className="lg:hidden">Bag</span>
            <span className="hidden lg:inline">Back to bag</span>
          </Link>
        </div>
        <Logo size={[16.667, 25]} />
        <p className="w-16 text-right text-[11px] font-medium tracking-[0.05em] text-soft uppercase lg:w-60 lg:text-[12px]">
          Secure<span className="hidden lg:inline"> checkout</span>
        </p>
      </header>
      {children}
    </>
  );
}
