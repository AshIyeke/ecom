import { Logo } from "@/components/layout/logo";

/** Pay-by-link frame (Figma 441:89): wordmark and Secure, nothing to wander off to. */
export default function PayLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <header className="flex items-center justify-between border-b border-line p-4 lg:px-12 lg:py-6">
        <span className="w-16 lg:w-60" />
        <Logo size={[16.667, 25]} />
        <p className="w-16 text-right text-[11px] font-medium tracking-[0.05em] text-soft uppercase lg:w-60 lg:text-[12px]">Secure</p>
      </header>
      {children}
    </>
  );
}
