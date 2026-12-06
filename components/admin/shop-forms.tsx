"use client";

import { useActionState } from "react";
import { ActionForm } from "@/components/admin/action-form";
import { addStaff, saveSettingsGroup, saveTemplates, setMessageStatus, setStaffRole } from "@/lib/actions/admin/shop";
import { FormMessage } from "@/components/admin/order-actions";
import type { SettingGroup } from "@/lib/admin/settings-fields";
import { Button } from "@/components/ui/button";
import { Checkbox, FieldHint, Input, Label, Select } from "@/components/ui/input";

export function SettingsGroupForm({ group, values }: { group: SettingGroup; values: unknown[] }) {
  const [state, action, pending] = useActionState(saveSettingsGroup, {});
  return (
    <ActionForm action={action} className="grid grid-cols-1 gap-4 sm:grid-cols-2">
      <input type="hidden" name="group" value={group.key} />
      {group.fields.map((f, i) => {
        const v = values[i];
        const id = `${group.key}-${i}`;
        if (f.kind === "bool") return <div key={id} className="sm:col-span-2"><Checkbox name={`f${i}`} defaultChecked={!!v} label={f.label} />{f.hint && <FieldHint>{f.hint}</FieldHint>}</div>;
        const shown = v == null ? "" : f.kind === "percent" ? String(Math.round(Number(v) * 1000) / 10) : Array.isArray(v) ? v.join(", ") : String(v);
        return (
          <div key={id} className={f.kind === "text" || f.kind === "emails" ? "sm:col-span-2" : ""}>
            <Label htmlFor={id}>{f.label}</Label>
            <Input id={id} name={`f${i}`} defaultValue={shown} type={f.kind === "time" ? "time" : "text"} inputMode={["int", "naira", "percent"].includes(f.kind) ? "decimal" : undefined} className={`h-11 ${["int", "naira", "percent"].includes(f.kind) ? "tabular-nums" : ""}`} />
            {f.hint && <FieldHint>{f.hint}</FieldHint>}
          </div>
        );
      })}
      <div className="sm:col-span-2"><Button size="sm" disabled={pending}>Save</Button><FormMessage state={state} /></div>
    </ActionForm>
  );
}

type Template = { key: string; name: string; audience: string; email_enabled: boolean; marketing: boolean; phase: number };

export function TemplatesForm({ templates }: { templates: Template[] }) {
  const [state, action, pending] = useActionState(saveTemplates, {});
  return (
    <ActionForm action={action} className="flex flex-col gap-3">
      {(["customer", "staff"] as const).map((aud) => (
        <fieldset key={aud} className="flex flex-col gap-3">
          <legend className="mb-2 text-meta text-soft">{aud === "customer" ? "To shoppers" : "To staff"}</legend>
          {templates.filter((t) => t.audience === aud).map((t) => (
            <Checkbox key={t.key} name={`t-${t.key}`} defaultChecked={t.email_enabled}
              label={<>{t.name}{t.marketing && <span className="text-soft"> · marketing (consent only)</span>}{t.phase > 1 && <span className="text-soft"> · later phase</span>}</>} />
          ))}
        </fieldset>
      ))}
      <div><Button size="sm" disabled={pending}>Save emails</Button><FormMessage state={state} /></div>
    </ActionForm>
  );
}

export function StaffRoleForm({ userId, role, self }: { userId: string; role: string; self: boolean }) {
  const [state, action, pending] = useActionState(setStaffRole, {});
  return (
    <ActionForm action={action} className="flex flex-wrap items-center gap-2">
      <input type="hidden" name="userId" value={userId} />
      <label htmlFor={`role-${userId}`} className="sr-only">Role</label>
      <Select id={`role-${userId}`} name="role" defaultValue={role} className="h-10 w-40">
        <option value="owner">Owner</option>
        <option value="manager">Manager</option>
        <option value="fulfilment">Fulfilment</option>
        {!self && <option value="user">No staff access</option>}
      </Select>
      <Button size="sm" variant="secondary" disabled={pending}>Change</Button>
      <FormMessage state={state} />
    </ActionForm>
  );
}

export function AddStaffForm() {
  const [state, action, pending] = useActionState(addStaff, {});
  return (
    <ActionForm key={state.at ?? 0} action={action} className="grid grid-cols-1 gap-4 sm:grid-cols-[1fr_180px_auto] sm:items-end">
      <div><Label htmlFor="s-email">Email</Label><Input id="s-email" name="email" type="email" required className="h-11" /></div>
      <div>
        <Label htmlFor="s-role">Role</Label>
        <Select id="s-role" name="role" defaultValue="fulfilment" className="h-11"><option value="manager">Manager</option><option value="fulfilment">Fulfilment</option><option value="owner">Owner</option></Select>
      </div>
      <Button size="sm" disabled={pending}>Add</Button>
      <div className="sm:col-span-3"><FormMessage state={state} /></div>
    </ActionForm>
  );
}

export function MessageStatusForm({ id, status }: { id: string; status: string }) {
  const [state, action, pending] = useActionState(setMessageStatus, {});
  const moves = ([["open", "Mark open"], ["replied", "Mark replied"], ["closed", "Close"], ["new", "Back to new"]] as const).filter(([k]) => k !== status && !(status === "new" && k === "new"));
  return (
    <ActionForm action={action} className="flex flex-wrap items-center gap-2">
      <input type="hidden" name="id" value={id} />
      {moves.map(([k, l]) => <Button key={k} size="sm" variant="secondary" name="status" value={k} disabled={pending}>{l}</Button>)}
      <FormMessage state={state} />
    </ActionForm>
  );
}
