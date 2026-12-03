import { requirePageRole } from "@/lib/admin/session";
import { getSettingsRows, listTemplates } from "@/lib/admin/data/shop";
import { getAt, SETTING_GROUPS } from "@/lib/admin/settings-fields";
import { AdminHeader, Panel } from "@/components/admin/ui";
import { SettingsGroupForm, TemplatesForm } from "@/components/admin/shop-forms";
import { dateTime } from "@/lib/format";

export const metadata = { title: "Settings" };

export default async function Settings() {
  await requirePageRole(["owner"]);
  const [rows, templates] = await Promise.all([getSettingsRows(), listTemplates()]);
  return (
    <>
      <AdminHeader eyebrow="Shop" title="Settings">The shop&rsquo;s open decisions live here. Changes show on the shop straight away and are written to the activity log.</AdminHeader>
      <nav aria-label="Sections" className="mb-8 flex flex-wrap gap-x-5 gap-y-2 text-meta">
        {SETTING_GROUPS.map((g) => <a key={g.key} href={`#${g.key}`} className="underline-offset-4 hover:underline">{g.title}</a>)}
        <a href="#emails" className="underline-offset-4 hover:underline">Emails</a>
      </nav>
      <div className="gap-6 xl:columns-2 [&>section]:mb-6 [&>section]:break-inside-avoid">
        {SETTING_GROUPS.map((g) => {
          const row = rows[g.key];
          const note = (row?.value as { status?: string } | undefined)?.status;
          return (
            <section key={g.key} id={g.key} className="scroll-mt-6">
              <Panel title={g.title}>
                {(g.intro || note) && <p className="mb-4 text-meta font-normal text-soft">{[g.intro, note && `Stored note: ${note}`].filter(Boolean).join(" ")}</p>}
                <SettingsGroupForm group={g} values={g.fields.map((f) => getAt(row?.value, f.path) ?? null)} />
                {row?.updated_at && <p className="mt-4 text-meta font-normal text-soft">Last changed {dateTime(row.updated_at)}</p>}
              </Panel>
            </section>
          );
        })}
        <section id="emails" className="scroll-mt-6">
          <Panel title="Emails">
            <p className="mb-4 text-meta font-normal text-soft">Untick an email to stop sending it. WhatsApp and SMS wait for a provider.</p>
            <TemplatesForm templates={templates} />
          </Panel>
        </section>
      </div>
    </>
  );
}
