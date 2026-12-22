import { describe, expect, it } from "vitest";

import { formatDate, formatDateTime } from "../utils/dates.js";

describe("formatDate", () => {
  it("renders YYYY-MM-DD as MM-DD-YYYY", () => {
    expect(formatDate("2026-11-20")).toBe("11-20-2026");
    expect(formatDate("2030-01-05")).toBe("01-05-2030");
  });

  it("takes the date portion of an ISO timestamp", () => {
    expect(formatDate("2026-11-12T10:00:00Z")).toBe("11-12-2026");
  });

  it("returns an empty string for empty input", () => {
    expect(formatDate("")).toBe("");
    expect(formatDate(null)).toBe("");
    expect(formatDate(undefined)).toBe("");
  });

  it("passes non-ISO values through unchanged", () => {
    expect(formatDate("Nov 2026")).toBe("Nov 2026");
  });
});

describe("formatDateTime", () => {
  it("renders the date as MM-DD-YYYY with a local time", () => {
    const rendered = formatDateTime("2026-11-12T10:00:00Z");
    expect(rendered).toMatch(/^11-12-2026 \d{1,2}:\d{2}\s?(AM|PM)$/);
  });

  it("treats SQLite UTC timestamps without a zone suffix as UTC", () => {
    const rendered = formatDateTime("2026-11-12 10:00:00");
    expect(rendered).toMatch(/^11-12-2026 \d{1,2}:\d{2}\s?(AM|PM)$/);
    expect(rendered.slice(0, 10)).toBe("11-12-2026");
  });

  it("falls back to formatDate for values that are not timestamps", () => {
    expect(formatDateTime("2026-11-20")).toBe("11-20-2026");
    expect(formatDateTime("")).toBe("");
  });
});
