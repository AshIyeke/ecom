import { getContentBlock } from "@/lib/data/settings";

export async function AnnouncementBar() {
  const block = await getContentBlock<{ items: string[] }>("announcement");
  const items = block?.items?.length ? block.items : ["Same-day delivery across Lagos", "Two free samples with every order"];
  return (
    <aside aria-label="Announcements" className="bg-ink px-edge py-2.5 text-center text-meta text-on-ink">
      {items.join(" · ")}
    </aside>
  );
}
