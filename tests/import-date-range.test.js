import test from "node:test";
import assert from "node:assert/strict";
import { importDateRange } from "../src/services/import-date-range.js";

test("inclusive message dates use configured calendar boundaries including DST", () => {
  const now = Date.parse("2026-10-29T12:00:00Z");
  const india = importDateRange("2026-01-01", "2026-01-01", "Asia/Kolkata", now);
  assert.equal(new Date(india.since * 1000).toISOString(), "2025-12-31T18:30:00.000Z");
  assert.equal(india.before - india.since, 86400);
  const spring = importDateRange("2026-03-08", "2026-03-08", "America/New_York", now);
  const autumn = importDateRange("2025-11-02", "2025-11-02", "America/New_York", now);
  assert.equal(spring.before - spring.since, 23 * 3600);
  assert.equal(autumn.before - autumn.since, 25 * 3600);
});

test("invalid, reversed, future and nonexistent calendar dates are rejected", () => {
  const now = Date.parse("2026-10-29T12:00:00Z");
  for (const [start, end] of [["2026-02-30", "2026-03-01"], ["2026-02-02", "2026-02-01"],
    ["2027-01-01", "2027-01-02"], ["bad", "2026-01-01"]])
    assert.throws(() => importDateRange(start, end, "Asia/Kolkata", now));
  assert.throws(() => importDateRange("2011-12-30", "2011-12-30", "Pacific/Apia", now), /did not exist/);
  assert.equal(importDateRange("2026-10-29", "2026-10-29", "UTC", now).before, now / 1000);
});

test("91 inclusive calendar days allow mid-month starts and reject day 92 across leap years and DST", () => {
  const now = Date.parse("2026-10-31T12:00:00Z");
  for (const [start, end, tooLate] of [["2026-01-01","2026-04-01","2026-04-02"],["2026-01-15","2026-04-15","2026-04-16"],["2024-01-15","2024-04-14","2024-04-15"],["2025-11-15","2026-02-13","2026-02-14"]]) {
    for(const zone of ["Asia/Kolkata","America/New_York"]) {
      assert.doesNotThrow(() => importDateRange(start, end, zone, now));
      assert.throws(() => importDateRange(start, tooLate, zone, now), /91 days/);
    }
  }
});
