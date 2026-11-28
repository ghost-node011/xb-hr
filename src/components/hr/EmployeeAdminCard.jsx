import { useState } from "react";
import { Copy, KeyRound, Pencil } from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { useHRData } from "../../context/HRDataContext";
import { DEPARTMENTS } from "../../data/departments";
import { Button } from "../Button";
import { Card } from "../Card";
import { Modal } from "../Modal";
import { Field, Input, Select } from "../Input";

/**
 * HR/admin actions on someone's profile: edit their details and issue a new
 * temporary password. HR can't touch an admin's account; admins can.
 */
export function EmployeeAdminCard({ employee }) {
  const { currentUser } = useAuth();
  const data = useHRData();
  const [editing, setEditing] = useState(false);
  const [reset, setReset] = useState(null); // { email, tempPassword }
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  const isAdmin = currentUser.role === "admin";
  if (!["admin", "hr"].includes(currentUser.role)) return null;
  const locked = employee.role === "admin" && !isAdmin;

  async function resetPassword() {
    if (!confirm(`Give ${employee.name} a new temporary password? Their current password will stop working.`)) return;
    setBusy(true);
    setError(null);
    try {
      setReset(await data.resetPassword(employee.id));
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Card title="HR actions">
      {locked ? (
        <p className="text-sm text-muted-foreground">Only an admin can change an admin's account.</p>
      ) : (
        <div className="flex flex-wrap gap-2">
          <Button size="sm" variant="outline" onClick={() => setEditing(true)}>
            <Pencil className="h-3.5 w-3.5" /> Edit details
          </Button>
          <Button size="sm" variant="outline" onClick={resetPassword} disabled={busy}>
            <KeyRound className="h-3.5 w-3.5" /> Reset password
          </Button>
        </div>
      )}
      {error && <p className="mt-3 text-sm text-danger">{error}</p>}
      {reset && (
        <div className="mt-4 rounded-lg border border-success/30 bg-success-soft p-3 text-sm">
          <p className="font-medium">New sign-in for {employee.name}</p>
          <p className="mt-1 text-muted-foreground">
            {reset.email} ·{" "}
            <span className="rounded bg-surface px-1.5 py-0.5 font-mono text-foreground">{reset.tempPassword}</span>
            <button
              type="button"
              onClick={() => navigator.clipboard?.writeText(`${reset.email}\n${reset.tempPassword}`)}
              className="ml-1.5 inline-grid h-6 w-6 place-items-center rounded align-middle hover:bg-surface"
              aria-label="Copy"
            >
              <Copy className="h-3.5 w-3.5" />
            </button>
          </p>
          <p className="mt-1 text-xs text-muted-foreground">Shown once. They'll set their own password when they sign in.</p>
        </div>
      )}
      {editing && <EditEmployeeModal employee={employee} isAdmin={isAdmin} onClose={() => setEditing(false)} />}
    </Card>
  );
}

const ROLES = [
  { id: "employee", name: "Employee" },
  { id: "manager", name: "Manager" },
  { id: "hr", name: "HR" },
  { id: "admin", name: "Admin" },
];

function EditEmployeeModal({ employee, isAdmin, onClose }) {
  const { currentUser } = useAuth();
  const data = useHRData();
  const [form, setForm] = useState({
    name: employee.name,
    email: employee.email,
    phone: employee.phone ?? "",
    title: employee.title,
    department: employee.department,
    role: employee.role,
    managerId: employee.managerId ?? "",
    location: employee.location ?? "",
    employmentType: employee.employmentType ?? "Full-time",
    dateOfJoining: employee.dateOfJoining,
  });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await data.updateEmployee(employee.id, form);
      onClose();
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }

  return (
    <Modal open onClose={onClose} title={`Edit ${employee.name}`} size="lg">
      <form onSubmit={submit} className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Full name" required>
            <Input value={form.name} onChange={set("name")} />
          </Field>
          <Field label="Work email" required>
            <Input type="email" value={form.email} onChange={set("email")} />
          </Field>
          <Field label="Job title" required>
            <Input value={form.title} onChange={set("title")} />
          </Field>
          <Field label="Phone">
            <Input value={form.phone} onChange={set("phone")} />
          </Field>
          <Field label="Department" required>
            <Select value={form.department} onChange={set("department")}>
              {DEPARTMENTS.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Reports to">
            <Select value={form.managerId} onChange={set("managerId")}>
              <option value="">No one</option>
              {data.employees
                .filter((e) => e.id !== employee.id)
                .map((e) => (
                  <option key={e.id} value={e.id}>
                    {e.name}
                  </option>
                ))}
            </Select>
          </Field>
          <Field label="Portal role">
            <Select value={form.role} onChange={set("role")} disabled={employee.id === currentUser.id}>
              {ROLES.filter((r) => isAdmin || r.id !== "admin").map((r) => (
                <option key={r.id} value={r.id}>
                  {r.name}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Location">
            <Input value={form.location} onChange={set("location")} />
          </Field>
          <Field label="Employment type">
            <Select value={form.employmentType} onChange={set("employmentType")}>
              {["Full-time", "Part-time", "Contract", "Intern"].map((t) => (
                <option key={t}>{t}</option>
              ))}
            </Select>
          </Field>
          <Field label="Date of joining">
            <Input type="date" value={form.dateOfJoining} onChange={set("dateOfJoining")} />
          </Field>
        </div>
        <p className="text-xs text-muted-foreground">
          Changing the date of joining changes how much leave has accrued. Probation is managed on its own card.
        </p>
        {error && <p className="text-sm text-danger">{error}</p>}
        <Button type="submit" disabled={busy} className="w-full">
          Save changes
        </Button>
      </form>
    </Modal>
  );
}
