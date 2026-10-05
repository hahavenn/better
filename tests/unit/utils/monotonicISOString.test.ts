import { describe, expect, it } from "vitest";

import monotonicISOString from "~~/server/utils/dates/monotonicISOString.js";

describe("monotonicISOString", () => {
  it("returns now as is when there is no previously issued timestamp", () => {
    const now = "2026-04-26T15:49:30.472Z";

    expect(monotonicISOString(now, null)).toBe(now);
  });

  it("returns now as is when it is later than previous", () => {
    const now = "2026-04-26T15:49:31.000Z";
    const previous = "2026-04-26T15:49:30.472Z";

    expect(monotonicISOString(now, previous)).toBe(now);
  });

  it("returns previous + 1ms when now is equal to previous", () => {
    const now = "2026-04-26T15:49:30.472Z";

    expect(monotonicISOString(now, now)).toBe("2026-04-26T15:49:30.473Z");
  });

  it("returns previous + 1ms when now is earlier than previous", () => {
    const now = "2026-04-26T15:49:30.000Z";
    const previous = "2026-04-26T15:49:30.472Z";

    expect(monotonicISOString(now, previous)).toBe("2026-04-26T15:49:30.473Z");
  });

  it("produces a strictly ascending sequence when chained", () => {
    const now = "2026-04-26T15:49:30.472Z";

    const first = monotonicISOString(now, null);
    const second = monotonicISOString(now, first);
    const third = monotonicISOString(now, second);

    expect(Date.parse(first)).toBeLessThan(Date.parse(second));
    expect(Date.parse(second)).toBeLessThan(Date.parse(third));
  });
});
