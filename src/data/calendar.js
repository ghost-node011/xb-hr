// Weekly offs, the holiday calendar and the leave days they imply —
// mirroring the backend so forms can show the real cost before submitting.

/** The weekdays (0 = Sunday) someone has off: their department's own, or the company's. */
export function weeklyOffDaysFor(employee, settings) {
  return settings?.weeklyOffDaysByDepartment?.[employee?.department] ?? settings?.weeklyOffDays ?? [0];
}

/** The public (not optional) holiday on `iso`, if any. */
export function publicHolidayOn(holidays, iso) {
  return holidays.find((h) => h.date === iso && !h.optional) ?? null;
}

/** Leave days a range costs: dates that are neither a weekly off nor a public holiday. */
export function leaveWorkingDays(startIso, endIso, offDays, holidays) {
  if (!startIso || !endIso || endIso < startIso) return 0;
  const publicDates = new Set(holidays.filter((h) => !h.optional).map((h) => h.date));
  let count = 0;
  const d = new Date(startIso + "T00:00:00Z");
  const end = new Date(endIso + "T00:00:00Z");
  while (d <= end) {
    const iso = d.toISOString().slice(0, 10);
    if (!offDays.includes(d.getUTCDay()) && !publicDates.has(iso)) count++;
    d.setUTCDate(d.getUTCDate() + 1);
  }
  return count;
}

export const WEEKDAY_NAMES = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

/** "Sunday", "Saturday and Sunday" — Monday-first, the way people read a week. */
export function describeWeekdays(days) {
  const names = [...days].sort((a, b) => ((a + 6) % 7) - ((b + 6) % 7)).map((d) => WEEKDAY_NAMES[d]);
  if (names.length === 0) return "None";
  return names.length > 1 ? `${names.slice(0, -1).join(", ")} and ${names.at(-1)}` : names[0];
}
