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

// Renders a stored YYYY-MM-DD date string (or the date portion of an ISO
// timestamp) as MM-DD-YYYY for display. Missing values return "".
export function formatDate(value) {
  if (!value) {
    return "";
  }
  const text = String(value);
  const match = text.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!match) {
    return text;
  }
  return `${match[2]}-${match[3]}-${match[1]}`;
}

// Renders a timestamp as "MM-DD-YYYY h:mm AM/PM" in the browser's local
// timezone. Accepts SQLite UTC timestamps ("YYYY-MM-DD HH:MM:SS") and ISO
// 8601 strings. Unrecognised input falls back to formatDate.
export function formatDateTime(value) {
  if (!value) {
    return "";
  }
  const raw = String(value).trim();
  // A bare calendar date carries no time to show.
  if (/^\d{4}-\d{2}-\d{2}$/.test(raw)) {
    return formatDate(raw);
  }
  let normalized = raw;
  const hasZone = /(Z|[+-]\d{2}:?\d{2})$/i.test(raw);
  if (
    !hasZone &&
    (/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}/.test(raw) ||
      /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(raw))
  ) {
    // SQLite CURRENT_TIMESTAMP has no zone suffix but is UTC.
    normalized = `${raw.replace(" ", "T")}Z`;
  }
  const parsed = new Date(normalized);
  if (Number.isNaN(parsed.getTime())) {
    return formatDate(raw);
  }
  const month = String(parsed.getMonth() + 1).padStart(2, "0");
  const day = String(parsed.getDate()).padStart(2, "0");
  const date = formatDate(`${parsed.getFullYear()}-${month}-${day}`);
  const time = parsed.toLocaleTimeString([], {
    hour: "numeric",
    minute: "2-digit",
  });
  return `${date} ${time}`;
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
