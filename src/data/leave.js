// Leave requests/balances live in the backend — this file only keeps the
// static leave-type metadata used to label and colour the UI.
//
// Every type is *earned monthly* — 1 casual, 1 sick and 0.5 emergency a
// month by default — so a balance is what the person has accrued to date.
// The actual rates are company settings (HR can change them), so only
// names and notes live here.
export const LEAVE_TYPES = [
  {
    id: "casual",
    name: "Casual Leave",
    short: "CL",
    color: "#1f2a6b",
    accrues: true,
    note: "For planned time off — apply ahead so your manager can plan around it.",
  },
  {
    id: "sick",
    name: "Sick Leave",
    short: "SL",
    color: "#b91c1c",
    accrues: true,
    note: "Tell your manager as soon as you can.",
  },
  {
    id: "emergency",
    name: "Emergency Leave",
    short: "EML",
    color: "#e8871e",
    accrues: true,
    note: "For something urgent and unplanned.",
  },
];

export const ACCRUED_LEAVE_TYPES = LEAVE_TYPES.filter((t) => t.accrues);
// Xpand Bharat has no fixed-allowance leave types; kept so the pages that
// list them render nothing rather than needing a separate code path.
export const ALLOWANCE_LEAVE_TYPES = LEAVE_TYPES.filter((t) => !t.accrues);

export function leaveTypeName(id) {
  return LEAVE_TYPES.find((t) => t.id === id)?.name ?? id;
}

/** Xpand Bharat has no notice period for leave. */
export function requiredNoticeDays() {
  return 0;
}

const MONTH_NAMES = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

/** e.g. "1 April – 31 March", from the configured leave-year start month. */
export function leaveYearLabel(startMonth) {
  const start = MONTH_NAMES[(startMonth - 1) % 12];
  const endMonth = MONTH_NAMES[(startMonth + 10) % 12];
  return `1 ${start} – end of ${endMonth}`;
}

/** Formats an accrued figure without a trailing ".0" on whole days. */
export function formatDays(n) {
  const rounded = Math.round(n * 10) / 10;
  return Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(1);
}
