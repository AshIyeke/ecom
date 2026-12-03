import { requirePageRole } from "@/lib/admin/session";
import { listStaff } from "@/lib/admin/data/shop";
import { AdminHeader, Panel, Table } from "@/components/admin/ui";
import { AddStaffForm, StaffRoleForm } from "@/components/admin/shop-forms";
import { dateTime } from "@/lib/format";

export const metadata = { title: "Staff" };

export default async function Staff() {
  const me = await requirePageRole(["owner"]);
  const staff = await listStaff();
  return (
    <>
      <AdminHeader eyebrow="Shop" title="Staff">Owners see everything. Managers run the shop day to day but not settings or staff. Fulfilment packs, sends and receives stock.</AdminHeader>
      <Panel title="Add someone"><AddStaffForm /></Panel>
      <div className="mt-6">
        <Table head={["Person", "Role", "Last action"]}>
          {staff.map((s) => (
            <tr key={s.id}>
              <td>{s.email}{s.id === me.id && <span className="text-soft"> (you)</span>}{s.name && <p className="text-meta font-normal text-soft">{s.name}</p>}</td>
              <td><StaffRoleForm userId={s.id} role={s.role} self={s.id === me.id} /></td>
              <td className="text-soft">{s.lastAction ? dateTime(s.lastAction) : "—"}</td>
            </tr>
          ))}
        </Table>
      </div>
    </>
  );
}
