import { describe, expect, it } from "vitest";

import isSupportedTimeZone from "~~/shared/helpers/dateTime/isSupportedTimeZone.js";

describe("isSupportedTimeZone", () => {
  it.each([
    "UTC",
    "Europe/Moscow",
    "America/New_York",
    "Asia/Kolkata",
  ])("accepts %s", (value) => {
    expect(isSupportedTimeZone(value)).toBe(true);
  });
  it.each([
    "",
    "GMT",
    "EST",
    "+03:00",
    "Mars/Unknown",
    "x".repeat(101),
  ])("rejects %s", (value) => {
    expect(isSupportedTimeZone(value)).toBe(false);
  });
});
