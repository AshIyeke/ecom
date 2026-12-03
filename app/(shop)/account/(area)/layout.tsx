import { AccountMenu } from "@/components/account/account-menu";
import { getAccountUser } from "@/lib/data/account";

export default async function AccountLayout({ children }: { children: React.ReactNode }) {
  await getAccountUser();
  return (
    <div className="px-edge pt-8 pb-section lg:pt-12">
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-[220px_1fr] lg:gap-16">
        <aside className="min-w-0 lg:pt-2">
          <AccountMenu />
        </aside>
        <div className="min-w-0">{children}</div>
      </div>
    </div>
  );
}
