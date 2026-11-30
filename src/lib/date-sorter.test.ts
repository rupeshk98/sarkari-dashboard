import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  parseLastDateToTimestamp,
  sortJobsByLastDateDesc,
  computeAutoJobStatus,
} from "./date-sorter.ts";

describe("parseLastDateToTimestamp", () => {
  it("should return 0 for falsy or empty inputs", () => {
    assert.strictEqual(parseLastDateToTimestamp(null), 0);
    assert.strictEqual(parseLastDateToTimestamp(undefined), 0);
    assert.strictEqual(parseLastDateToTimestamp(""), 0);
    assert.strictEqual(parseLastDateToTimestamp("   "), 0);
  });

  it("should return 0 for non-date phrases", () => {
    assert.strictEqual(parseLastDateToTimestamp("Coming Soon"), 0);
    assert.strictEqual(parseLastDateToTimestamp("As per rules"), 0);
    assert.strictEqual(parseLastDateToTimestamp("Notify Soon"), 0);
    assert.strictEqual(parseLastDateToTimestamp("N/A"), 0);
    assert.strictEqual(parseLastDateToTimestamp("TBA"), 0);
  });

  it("should strip prefixes before parsing", () => {
    const raw = parseLastDateToTimestamp("31/12/2026");
    const withPrefix1 = parseLastDateToTimestamp("Last Date: 31/12/2026");
    const withPrefix2 = parseLastDateToTimestamp("Apply Till: 31/12/2026");
    const withPrefix3 = parseLastDateToTimestamp("Extended to: 31/12/2026");

    assert.ok(raw > 0);
    assert.strictEqual(withPrefix1, raw);
    assert.strictEqual(withPrefix2, raw);
    assert.strictEqual(withPrefix3, raw);
  });

  it("should parse DD/MM/YYYY, DD-MM-YYYY, and DD.MM.YYYY formats", () => {
    const slash = parseLastDateToTimestamp("15/08/2026");
    const dash = parseLastDateToTimestamp("15-08-2026");
    const dot = parseLastDateToTimestamp("15.08.2026");

    assert.ok(slash > 0);
    assert.strictEqual(dash, slash);
    assert.strictEqual(dot, slash);

    const d = new Date(slash);
    assert.strictEqual(d.getFullYear(), 2026);
    assert.strictEqual(d.getMonth(), 7); // August is month 7 (0-indexed)
    assert.strictEqual(d.getDate(), 15);
  });

  it("should parse YYYY-MM-DD format", () => {
    const timestamp = parseLastDateToTimestamp("2026-10-25");
    assert.ok(timestamp > 0);
    const d = new Date(timestamp);
    assert.strictEqual(d.getFullYear(), 2026);
    assert.strictEqual(d.getMonth(), 9); // October
    assert.strictEqual(d.getDate(), 25);
  });

  it("should parse ordinal written dates like '30th September 2026'", () => {
    const timestamp = parseLastDateToTimestamp("30th September 2026");
    assert.ok(timestamp > 0);
    const d = new Date(timestamp);
    assert.strictEqual(d.getFullYear(), 2026);
    assert.strictEqual(d.getMonth(), 8); // September
    assert.strictEqual(d.getDate(), 30);
  });
});

describe("sortJobsByLastDateDesc", () => {
  it("should handle empty or non-array inputs safely", () => {
    // @ts-expect-error test invalid input
    assert.deepStrictEqual(sortJobsByLastDateDesc(null), []);
    assert.deepStrictEqual(sortJobsByLastDateDesc([]), []);
  });

  it("should sort items by lastDate descending", () => {
    const jobs = [
      { id: 1, lastDate: "10/05/2026" },
      { id: 2, lastDate: "25/12/2026" },
      { id: 3, lastDate: "15/08/2026" },
    ];

    const sorted = sortJobsByLastDateDesc(jobs);
    assert.deepStrictEqual(
      sorted.map((j) => j.id),
      [2, 3, 1]
    );
  });

  it("should prioritize items with valid dates over items with no dates", () => {
    const jobs = [
      { id: 1, lastDate: "Coming Soon", createdAt: "2026-05-01T00:00:00Z" },
      { id: 2, lastDate: "15/06/2026", createdAt: "2026-01-01T00:00:00Z" },
      { id: 3, lastDate: null, createdAt: "2026-06-01T00:00:00Z" },
    ];

    const sorted = sortJobsByLastDateDesc(jobs);
    assert.strictEqual(sorted[0].id, 2); // Valid date comes first
  });

  it("should tie-break non-dated items by createdAt descending", () => {
    const jobs = [
      { id: 1, lastDate: null, createdAt: "2026-01-01T00:00:00Z" },
      { id: 2, lastDate: null, createdAt: "2026-03-01T00:00:00Z" },
      { id: 3, lastDate: null, createdAt: "2026-02-01T00:00:00Z" },
    ];

    const sorted = sortJobsByLastDateDesc(jobs);
    assert.deepStrictEqual(
      sorted.map((j) => j.id),
      [2, 3, 1]
    );
  });
});

describe("computeAutoJobStatus", () => {
  const baseTime = new Date("2026-11-05T12:00:00Z").getTime();
  const ONE_DAY_MS = 24 * 60 * 60 * 1000;

  it("should return 'Closed' when last date has already passed", () => {
    const job = {
      lastDate: "01/11/2026",
      createdAt: "2026-10-01T00:00:00Z",
    };
    assert.strictEqual(computeAutoJobStatus(job, baseTime), "Closed");
  });

  it("should return 'ALERT' when remaining time is within today/24 hours (diffDays <= 1)", () => {
    const today = new Date(baseTime);
    const day = String(today.getDate()).padStart(2, "0");
    const month = String(today.getMonth() + 1).padStart(2, "0");
    const year = today.getFullYear();

    const job = {
      lastDate: `${day}/${month}/${year}`,
      createdAt: "2026-10-01T00:00:00Z",
    };
    assert.strictEqual(computeAutoJobStatus(job, baseTime), "ALERT");
  });

  it("should return 'Closing Soon' when 2 to 5 days remaining", () => {
    const fourDaysLater = new Date(baseTime + 4 * ONE_DAY_MS);
    const day = String(fourDaysLater.getDate()).padStart(2, "0");
    const month = String(fourDaysLater.getMonth() + 1).padStart(2, "0");
    const year = fourDaysLater.getFullYear();

    const job = {
      lastDate: `${day}/${month}/${year}`,
      createdAt: "2026-10-01T00:00:00Z",
    };
    assert.strictEqual(computeAutoJobStatus(job, baseTime), "Closing Soon");
  });

  it("should return 'NEW' when published within 3 days", () => {
    const job = {
      lastDate: "31/12/2026",
      publishedAt: new Date(baseTime - 1 * ONE_DAY_MS).toISOString(),
    };
    assert.strictEqual(computeAutoJobStatus(job, baseTime), "NEW");
  });

  it("should preserve manual overrides 'REOPEN' and 'REVISED'", () => {
    const reopenJob = {
      lastDate: "31/12/2026",
      createdAt: "2026-08-01T00:00:00Z",
      status: "REOPEN",
    };
    const revisedJob = {
      lastDate: "31/12/2026",
      createdAt: "2026-08-01T00:00:00Z",
      status: "REVISED",
    };

    assert.strictEqual(computeAutoJobStatus(reopenJob, baseTime), "REOPEN");
    assert.strictEqual(computeAutoJobStatus(revisedJob, baseTime), "REVISED");
  });

  it("should default to 'Apply Online' for open applications", () => {
    const job = {
      lastDate: "31/12/2026",
      createdAt: "2026-08-01T00:00:00Z",
    };
    assert.strictEqual(computeAutoJobStatus(job, baseTime), "Apply Online");
  });
});
