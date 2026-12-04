import Image from "next/image";
import { cn } from "@/lib/utils";

/**
 * Sign-in frame (Figma 205:510): photo half (720 × 788) and a 440 px form centred in the other half.
 * Phone: the photo sits on top of the first step (206:505) and is left out on the code step (206:563).
 */
export function SignInFrame({ children, photoOnPhone = true }: { children: React.ReactNode; photoOnPhone?: boolean }) {
  return (
    <div className="flex flex-col lg:min-h-[788px] lg:flex-row">
      <div className={cn("relative aspect-[390/220] w-full shrink-0 lg:aspect-auto lg:w-1/2", !photoOnPhone && "max-lg:hidden")}>
        <Image src="/images/home/sign-in-hands.jpg" alt="" fill priority sizes="(min-width: 1024px) 50vw, 100vw" className="object-cover" />
      </div>
      <div className="flex flex-1 items-center justify-center px-4 pt-8 pb-14 lg:px-12 lg:py-20">
        <div className="flex w-full max-w-[440px] flex-col gap-5">{children}</div>
      </div>
    </div>
  );
}
