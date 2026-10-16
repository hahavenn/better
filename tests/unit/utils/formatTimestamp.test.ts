import { describe, expect, it } from "vitest";

import formatTimestamp from "~~/app/utils/date/formatTimestamp.js";

const RELATIVE_LABELS = {
  monthAgo: "месяц назад",
  today: "сегодня",
  yearAgo: "год назад",
  yesterday: "вчера",
};

function localTimestamp(
  year: number,
  month: number,
  day: number,
  hour = 12,
  minute = 0,
): string {
  return new Date(year, month - 1, day, hour, minute).toISOString();
}

function format(timestamp: string, now: Date) {
  return formatTimestamp(timestamp, {
    locale: "ru",
    now,
    relativeLabels: RELATIVE_LABELS,
  });
}

describe("formatTimestamp", () => {
  it("formats the exact date and time in the requested locale", () => {
    const timestamp = localTimestamp(2026, 10, 15, 16, 34);

    expect(format(timestamp, new Date(2026, 9, 16, 12))).toMatchObject({
      date: "15.10.2026",
      time: "16:34",
    });
    expect(
      formatTimestamp(timestamp, {
        locale: "en",
        now: new Date(2026, 9, 16, 12),
        relativeLabels: {
          monthAgo: "a month ago",
          today: "today",
          yearAgo: "a year ago",
          yesterday: "yesterday",
        },
      }),
    ).toMatchObject({
      date: "10/15/2026",
      time: "04:34 PM",
    });
  });

  it("labels timestamps from today and yesterday", () => {
    const now = new Date(2026, 9, 16, 12);

    expect(format(localTimestamp(2026, 10, 16, 8), now).relative).toBe(
      "сегодня",
    );
    expect(format(localTimestamp(2026, 10, 15, 23), now).relative).toBe(
      "вчера",
    );
  });

  it("uses localized calendar days from two through thirty days", () => {
    const now = new Date(2026, 9, 31, 12);

    expect(format(localTimestamp(2026, 10, 29), now).relative).toBe(
      "2 дня назад",
    );
    expect(format(localTimestamp(2026, 10, 1), now).relative).toBe(
      "30 дней назад",
    );
  });

  it("switches from days to completed calendar months", () => {
    const now = new Date(2026, 9, 16, 12);

    expect(format(localTimestamp(2026, 9, 15), now).relative).toBe(
      "месяц назад",
    );
    expect(format(localTimestamp(2026, 8, 16), now).relative).toBe(
      "2 месяца назад",
    );
    expect(format(localTimestamp(2025, 11, 16), now).relative).toBe(
      "11 месяцев назад",
    );
  });

  it("clamps a month-end anniversary after the day range", () => {
    const now = new Date(2025, 8, 30, 12);

    expect(format(localTimestamp(2025, 7, 31), now).relative).toBe(
      "2 месяца назад",
    );
  });

  it("uses completed calendar years and clamps leap-day anniversaries", () => {
    expect(
      format(localTimestamp(2024, 2, 29), new Date(2025, 1, 28, 12)).relative,
    ).toBe("год назад");
    expect(
      format(localTimestamp(2024, 10, 16), new Date(2026, 9, 16, 12)).relative,
    ).toBe("2 года назад");
  });

  it("omits relative text for future timestamps", () => {
    expect(
      format(localTimestamp(2026, 10, 17), new Date(2026, 9, 16, 12)).relative,
    ).toBeNull();
  });
});
