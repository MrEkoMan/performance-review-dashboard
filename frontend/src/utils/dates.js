// Central date helpers. All persisted dates in this app are YYYY-MM-DD
// strings. Browser-local parsing (new Date("2026-11-24")) treats the string
// as UTC midnight, which shifts the calendar day for non-UTC users; these
// helpers work on the string itself so overdue/aging logic never drifts.

// Returns today's date as YYYY-MM-DD in the local timezone.
export function todayStr() {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${now.getFullYear()}-${month}-${day}`;
}

// True when the YYYY-MM-DD string is strictly before today (local time).
export function isOverdue(dateStr) {
  if (!dateStr) {
    return false;
  }
  return dateStr < todayStr();
}

// Days elapsed since the YYYY-MM-DD date (0 for today or future dates).
export function daysSince(dateStr) {
  if (!dateStr) {
    return null;
  }
  const [year, month, day] = dateStr.split("-").map(Number);
  const then = new Date(year, month - 1, day);
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  return Math.max(0, Math.round((today - then) / 86400000));
}
