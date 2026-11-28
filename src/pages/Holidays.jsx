import { useMemo, useState } from "react";
import { CalendarDays, Pencil, Plus, Trash2 } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useHRData } from "../context/HRDataContext";
import { todayISO } from "../lib/date";
import { cn } from "../lib/cn";
import { Button } from "../components/Button";
import { Modal } from "../components/Modal";
import { Field, Input } from "../components/Input";
import { describeWeekdays, weeklyOffDaysFor } from "../data/calendar";

const MONTHS = ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"];
// Quarter colours for the date tiles, so the year reads in blocks.
const TILE_TONES = [
  "border-primary text-primary [--tile:var(--primary)]",
  "border-success text-success [--tile:var(--success)]",
  "border-accent text-accent [--tile:var(--accent)]",
  "border-info text-info [--tile:var(--info)]",
];

const weekday = (iso) =>
  new Date(iso + "T00:00:00Z").toLocaleDateString("en-IN", { weekday: "long", timeZone: "UTC" });

export default function Holidays() {
  const { currentUser } = useAuth();
  const data = useHRData();
  const canManage = ["admin", "hr"].includes(currentUser.role);
  const today = todayISO();

  const years = useMemo(() => {
    const set = new Set(data.holidays.map((h) => Number(h.date.slice(0, 4))));
    const now = Number(today.slice(0, 4));
    set.add(now);
    set.add(now + 1);
    return [...set].sort();
  }, [data.holidays, today]);
  const [year, setYear] = useState(Number(today.slice(0, 4)));
  const [editing, setEditing] = useState(null); // null | {} (new) | holiday

  const list = data.holidays.filter((h) => h.date.startsWith(String(year)));
  const publicCount = list.filter((h) => !h.optional).length;
  const nextUp = data.holidays.find((h) => h.date >= today);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-semibold">Holidays</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            The company calendar. Weekly off: {describeWeekdays(weeklyOffDaysFor(currentUser, data.settings))}.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <select
            value={year}
            onChange={(e) => setYear(Number(e.target.value))}
            className="h-10 rounded-lg border border-border bg-surface px-3 text-sm font-medium"
            aria-label="Year"
          >
            {years.map((y) => (
              <option key={y} value={y}>
                Holidays in {y}
              </option>
            ))}
          </select>
          {canManage && (
            <Button onClick={() => setEditing({ date: `${year}-01-01`, name: "", optional: false })}>
              <Plus className="h-4 w-4" /> Add holiday
            </Button>
          )}
        </div>
      </div>

      {nextUp && (
        <div className="flex items-center gap-4 rounded-2xl border border-border bg-primary-soft p-5">
          <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-primary text-primary-foreground">
            <CalendarDays className="h-5 w-5" />
          </span>
          <div className="min-w-0">
            <p className="text-xs font-medium uppercase tracking-wide text-primary">Next holiday</p>
            <p className="truncate font-medium">
              {nextUp.name} · {weekday(nextUp.date)},{" "}
              {new Date(nextUp.date + "T00:00:00Z").toLocaleDateString("en-IN", { day: "numeric", month: "long", timeZone: "UTC" })}
              {nextUp.optional && " (optional)"}
            </p>
          </div>
        </div>
      )}

      <div className="rounded-2xl border border-border bg-surface">
        <div className="flex items-center justify-between border-b border-border px-5 py-4">
          <h3 className="font-display text-base font-semibold">Holidays in {year}</h3>
          <span className="text-xs text-muted-foreground">
            {publicCount} public · {list.length - publicCount} optional
          </span>
        </div>
        {list.length === 0 ? (
          <div className="px-5 py-12 text-center">
            <CalendarDays className="mx-auto h-8 w-8 text-muted-foreground" />
            <p className="mt-3 text-sm font-medium">No holidays added for {year} yet</p>
            <p className="mt-1 text-xs text-muted-foreground">
              {canManage ? "Add the company's holidays and they'll show up for everyone." : "HR will publish the calendar here."}
            </p>
          </div>
        ) : (
          <ul>
            {list.map((h) => {
              const month = Number(h.date.slice(5, 7)) - 1;
              const past = h.date < today;
              return (
                <li
                  key={h.id}
                  className={cn("group flex items-center gap-4 border-b border-border px-5 py-4 last:border-b-0", past && "opacity-55")}
                >
                  <div className={cn("w-14 shrink-0 overflow-hidden rounded-lg border-2 text-center", TILE_TONES[Math.floor(month / 3)])}>
                    <div className="bg-[var(--tile)] py-0.5 text-[10px] font-bold tracking-wide text-white">{MONTHS[month]}</div>
                    <div className="py-1 font-display text-xl font-semibold text-foreground">{Number(h.date.slice(8))}</div>
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-medium">{h.name}</p>
                    <p className="text-sm text-muted-foreground">{weekday(h.date)}</p>
                  </div>
                  {h.optional && (
                    <span className="shrink-0 rounded-md bg-success-soft px-2.5 py-1 text-xs font-medium text-success">Optional</span>
                  )}
                  {canManage && (
                    <div className="flex shrink-0 gap-1 opacity-100 transition sm:opacity-0 sm:group-hover:opacity-100">
                      <button
                        type="button"
                        onClick={() => setEditing(h)}
                        className="grid h-8 w-8 place-items-center rounded-lg text-muted-foreground hover:bg-surface-muted hover:text-foreground"
                        aria-label={`Edit ${h.name}`}
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => confirm(`Remove ${h.name}?`) && data.deleteHoliday(h.id)}
                        className="grid h-8 w-8 place-items-center rounded-lg text-muted-foreground hover:bg-danger-soft hover:text-danger"
                        aria-label={`Remove ${h.name}`}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </div>

      <p className="text-xs text-muted-foreground">
        Public holidays close attendance and aren't counted when someone takes leave around them. Optional holidays are
        listed for planning — they're working days unless you take leave.
      </p>

      {editing && (
        <HolidayModal
          holiday={editing}
          onClose={() => setEditing(null)}
          onSave={async (input) => {
            if (editing.id) await data.updateHoliday(editing.id, input);
            else await data.addHoliday(input);
            setYear(Number(input.date.slice(0, 4)));
            setEditing(null);
          }}
        />
      )}
    </div>
  );
}

function HolidayModal({ holiday, onClose, onSave }) {
  const [date, setDate] = useState(holiday.date);
  const [name, setName] = useState(holiday.name);
  const [optional, setOptional] = useState(Boolean(holiday.optional));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await onSave({ date, name: name.trim(), optional });
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }

  return (
    <Modal open onClose={onClose} title={holiday.id ? "Edit holiday" : "Add holiday"}>
      <form onSubmit={submit} className="space-y-4">
        <Field label="Name" required>
          <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Diwali" autoFocus />
        </Field>
        <Field label="Date" required>
          <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
        </Field>
        <label className="flex items-start gap-2.5 rounded-lg border border-border p-3 text-sm">
          <input
            type="checkbox"
            checked={optional}
            onChange={(e) => setOptional(e.target.checked)}
            className="mt-0.5 h-4 w-4 accent-primary"
          />
          <span>
            Optional holiday
            <span className="block text-xs text-muted-foreground">
              Still a working day — people can take leave for it if they want to.
            </span>
          </span>
        </label>
        {error && <p className="text-sm text-danger">{error}</p>}
        <Button type="submit" disabled={busy || !name.trim() || !date} className="w-full">
          {holiday.id ? "Save changes" : "Add holiday"}
        </Button>
      </form>
    </Modal>
  );
}
