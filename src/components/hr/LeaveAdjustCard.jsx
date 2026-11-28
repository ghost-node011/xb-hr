import { useState } from "react";
import { SlidersHorizontal, Trash2 } from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { useHRData } from "../../context/HRDataContext";
import { LEAVE_TYPES, formatDays, leaveTypeName } from "../../data/leave";
import { formatDate } from "../../lib/date";
import { Button } from "../Button";
import { Card } from "../Card";
import { Modal } from "../Modal";
import { Field, Input, Select } from "../Input";

/**
 * Leave balances, plus — for HR/admin — manual corrections: leave already
 * taken before the portal existed, comp-offs, or deductions. Each change
 * keeps its reason and who made it, and can be undone.
 */
export function LeaveAdjustCard({ employee }) {
  const { currentUser } = useAuth();
  const data = useHRData();
  const canAdjust = ["admin", "hr"].includes(currentUser.role);
  const [open, setOpen] = useState(false);
  const balances = data.leaveBalances[employee.id];
  const adjustments = employee.leaveAdjustments ?? [];

  return (
    <Card
      title="Leave balance"
      action={
        canAdjust && (
          <Button size="sm" variant="ghost" onClick={() => setOpen(true)}>
            <SlidersHorizontal className="h-3.5 w-3.5" /> Adjust
          </Button>
        )
      }
    >
      <div className="space-y-3">
        {LEAVE_TYPES.map((t) => {
          const b = balances[t.id];
          const left = b.quota - b.used;
          return (
            <div key={t.id}>
              <div className="flex items-center justify-between text-sm">
                <span>{t.name}</span>
                <span className="text-muted-foreground">
                  {formatDays(left)} / {formatDays(b.quota)} left
                </span>
              </div>
              <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-surface-muted">
                <div
                  className="h-full rounded-full"
                  style={{ width: b.quota > 0 ? `${Math.min(100, (b.used / b.quota) * 100)}%` : "0%", backgroundColor: t.color }}
                />
              </div>
            </div>
          );
        })}
      </div>

      {canAdjust && adjustments.length > 0 && (
        <div className="mt-5 border-t border-border pt-4">
          <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Adjustments</p>
          <ul className="mt-2 space-y-2">
            {adjustments.map((a) => (
              <li key={a.id} className="flex items-start gap-2 text-sm">
                <div className="min-w-0 flex-1">
                  <p>
                    {a.kind === "used" ? "Already taken" : a.days > 0 ? "Credited" : "Deducted"}:{" "}
                    <span className="font-medium">
                      {formatDays(Math.abs(a.days))} {leaveTypeName(a.leaveType).toLowerCase()}
                    </span>
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {a.reason} · {data.getEmployee(a.by)?.name ?? "HR"}, {formatDate(a.at)}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => confirm("Undo this adjustment?") && data.removeLeaveAdjustment(employee.id, a.id)}
                  className="grid h-7 w-7 shrink-0 place-items-center rounded-lg text-muted-foreground hover:bg-danger-soft hover:text-danger"
                  aria-label="Undo adjustment"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}

      {open && <AdjustModal employee={employee} onClose={() => setOpen(false)} />}
    </Card>
  );
}

const KINDS = [
  { id: "taken", label: "Leave already taken", hint: "Days used before the portal, or not applied for here.", kind: "used", sign: 1 },
  { id: "credit", label: "Credit extra days", hint: "e.g. a comp-off for working a holiday.", kind: "quota", sign: 1 },
  { id: "deduct", label: "Deduct days", hint: "Reduce what's available.", kind: "quota", sign: -1 },
];

function AdjustModal({ employee, onClose }) {
  const data = useHRData();
  const [type, setType] = useState(LEAVE_TYPES[0].id);
  const [choice, setChoice] = useState("taken");
  const [days, setDays] = useState("1");
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const option = KINDS.find((k) => k.id === choice);
  const b = data.leaveBalances[employee.id][type];
  const n = Number(days);
  const valid = n > 0 && Math.round(n * 2) === n * 2 && reason.trim();
  const after = option.kind === "used" ? b.quota - b.used - n : b.quota + option.sign * n - b.used;

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await data.addLeaveAdjustment(employee.id, { type, kind: option.kind, days: option.sign * n, reason: reason.trim() });
      onClose();
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }

  return (
    <Modal open onClose={onClose} title={`Adjust ${employee.name}'s leave`}>
      <form onSubmit={submit} className="space-y-4">
        <div className="space-y-2">
          {KINDS.map((k) => (
            <label
              key={k.id}
              className="flex cursor-pointer items-start gap-2.5 rounded-lg border border-border p-3 text-sm has-[:checked]:border-primary has-[:checked]:bg-primary-soft"
            >
              <input type="radio" name="kind" checked={choice === k.id} onChange={() => setChoice(k.id)} className="mt-0.5 accent-primary" />
              <span>
                {k.label}
                <span className="block text-xs text-muted-foreground">{k.hint}</span>
              </span>
            </label>
          ))}
        </div>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Leave type">
            <Select value={type} onChange={(e) => setType(e.target.value)}>
              {LEAVE_TYPES.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Days">
            <Input type="number" min="0.5" step="0.5" value={days} onChange={(e) => setDays(e.target.value)} />
          </Field>
        </div>
        <Field label="Reason" required>
          <Input value={reason} onChange={(e) => setReason(e.target.value)} placeholder="e.g. 2 days sick leave in October, before the portal" />
        </Field>
        {n > 0 && (
          <p className="text-xs text-muted-foreground">
            {leaveTypeName(type)}: {formatDays(b.quota - b.used)} available now → {formatDays(after)} after this change, for
            the current leave year.
          </p>
        )}
        {error && <p className="text-sm text-danger">{error}</p>}
        <Button type="submit" disabled={busy || !valid} className="w-full">
          Save adjustment
        </Button>
      </form>
    </Modal>
  );
}
