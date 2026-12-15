import { afterEach, describe, expect, it, vi } from "vitest";

import type { DateFormat } from "~~/shared/types/users.js";

import dateTime from "~~/app/utils/dateTime/index.js";

afterEach(() => vi.restoreAllMocks());

const FORMATS: [
  DateFormat,
  string,
  string,
][] = [
  [
    "dd.MM.yyyy",
    "22.11.2006",
    "22112006",
  ],
  [
    "dd/MM/yyyy",
    "22/11/2006",
    "22112006",
  ],
  [
    "MM/dd/yyyy",
    "11/22/2006",
    "11222006",
  ],
  [
    "yyyy-MM-dd",
    "2006-11-22",
    "20061122",
  ],
  [
    "locale",
    "11/22/2006",
    "11222006",
  ],
  [
    "long",
    "November 22, 2006",
    "November 22, 2006",
  ],
];

describe("dateTime calendar operations", () => {
  it.each(FORMATS)(
    "formats, masks and parses %s without guessing field order",
    (dateFormat, formatted, draft) => {
      const options = {
        dateFormat,
        locale: "en",
      };
      expect(dateTime.formatDate("2006-11-22", options)).toBe(formatted);
      expect(dateTime.maskDate(draft, options)).toBe(formatted);
      expect(dateTime.parseDate(formatted, options)).toEqual({
        value: "2006-11-22",
        valid: true,
        error: null,
      });
    },
  );

  it("localizes long dates and preserves years below 100", () => {
    for (const locale of [
      "ru",
      "en",
    ]) {
      for (const dateFormat of [
        "locale",
        "long",
      ] as const) {
        const options = {
          locale,
          dateFormat,
        };
        for (const value of [
          "0001-01-01",
          "0099-12-31",
          "2000-02-29",
        ]) {
          const formatted = dateTime.formatDate(value, options);
          expect(formatted).not.toBeNull();
          expect(dateTime.parseDate(formatted ?? "", options)).toMatchObject({
            value,
            valid: true,
          });
        }
      }
    }
  });

  it.each([
    "1900-02-29",
    "2023-02-29",
    "2024-04-31",
    "0000-01-01",
    "2024-1-01",
    "junk",
  ])("rejects invalid canonical date %s", (value) => {
    expect(dateTime.calendarDateParts(value)).toBeNull();
    expect(
      dateTime.formatDate(value, {
        locale: "ru",
        dateFormat: "long",
      }),
    ).toBeNull();
    expect(dateTime.shiftCalendarDate(value, 1)).toBeNull();
    expect(dateTime.getCalendarMonth(value, "en").days).toEqual([]);
  });

  it("shifts calendar days across leap boundaries and clamps month anniversaries", () => {
    expect(dateTime.calendarDateParts("2000-02-29")).toEqual({
      year: 2000,
      month: 2,
      day: 29,
    });
    expect(dateTime.shiftCalendarDate("2024-02-28", 1)).toBe("2024-02-29");
    expect(dateTime.shiftCalendarDate("2023-01-31", 0, 1)).toBe("2023-02-28");
    expect(dateTime.shiftCalendarDate("2024-02-29", 0, 12)).toBe("2025-02-28");
    expect(dateTime.shiftCalendarDate("0001-01-01", -1)).toBeNull();
    expect(dateTime.shiftCalendarDate("9999-12-31", 1)).toBeNull();
  });

  it.each([
    [
      "ru",
      "locale",
      1,
      "2026-10-26",
    ],
    [
      "en-US",
      "locale",
      0,
      "2026-11-01",
    ],
    [
      "ru",
      "sunday",
      0,
      "2026-11-01",
    ],
    [
      "en-US",
      "monday",
      1,
      "2026-10-26",
    ],
  ] as const)(
    "builds six weeks for %s with %s",
    (locale, weekStartsOn, firstDay, first) => {
      const grid = dateTime.getCalendarMonth(
        "2026-11-22",
        locale,
        weekStartsOn,
      );
      expect(grid.firstDay).toBe(firstDay);
      expect(grid.days).toHaveLength(42);
      expect(grid.days[0]).toBe(first);
      expect(new Set(grid.days).size).toBe(42);
      expect(grid.days).toContain("2026-11-30");
    },
  );

  it("uses null for grid cells outside supported years", () => {
    expect(
      dateTime.getCalendarMonth("0001-01-01", "en", "sunday").days[0],
    ).toBeNull();
    expect(
      dateTime.getCalendarMonth("9999-12-31", "en").days.at(-1),
    ).toBeNull();
  });
});

describe("dateTime manual input", () => {
  const OPTIONS = {
    locale: "ru",
    dateFormat: "dd.MM.yyyy",
  } as const;

  it.each([
    [
      "3",
      null,
    ],
    [
      "32",
      "day",
    ],
    [
      "00",
      "day",
    ],
    [
      "29.0",
      null,
    ],
    [
      "29.13",
      "month",
    ],
    [
      "31.04",
      "day",
    ],
    [
      "29.02.000",
      null,
    ],
    [
      "29.02.0000",
      "year",
    ],
    [
      "29.02.1900",
      "day",
    ],
    [
      "29.02.2023",
      "day",
    ],
  ])("validates only completed fields in %s", (input, error) => {
    expect(dateTime.parseDate(input, OPTIONS)).toEqual({
      value: null,
      valid: false,
      error,
    });
  });

  it("accepts empty dates, leap years and explicit one-digit boundaries", () => {
    expect(dateTime.parseDate("", OPTIONS)).toEqual({
      value: null,
      valid: true,
      error: null,
    });
    expect(dateTime.parseDate("29.02.2000", OPTIONS).value).toBe("2000-02-29");
    expect(dateTime.parseDate("1.2.2006", OPTIONS).value).toBe("2006-02-01");
    expect(dateTime.maskDate("1.2.2006", OPTIONS)).toBe("1.2.2006");
    expect(
      dateTime.parseDate("2006-1-2", {
        locale: "en",
        dateFormat: "yyyy-MM-dd",
      }).valid,
    ).toBe(false);
  });

  it.each([
    [
      "31.12.1999",
      "year",
    ],
    [
      "01.01.2000",
      "month",
    ],
    [
      "01.02.2000",
      "day",
    ],
    [
      "16.12.2026",
      "day",
    ],
  ])("reports the field violating bounds for %s", (input, error) => {
    expect(
      dateTime.parseDate(input, OPTIONS, {
        min: "2000-02-02",
        max: "2026-12-15",
      }).error,
    ).toBe(error);
  });

  it.each([
    "221120067",
    "22.11.20067",
    "22/11/2006",
    "22a11",
    "22..11.2006",
  ])("rejects the entire unsupported edit %s", (input) => {
    expect(dateTime.maskDate(input, OPTIONS)).toBeNull();
  });

  it("inserts separators progressively and normalizes fullwidth digits", () => {
    expect(dateTime.maskDate("221", OPTIONS)).toBe("22.1");
    expect(dateTime.maskDate("22.112", OPTIONS)).toBe("22.11.2");
    expect(dateTime.maskDate("２２１１２００６", OPTIONS)).toBe("22.11.2006");
  });

  it("validates completed textual months and partially entered literals", () => {
    const options = {
      locale: "en",
      dateFormat: "long",
    } as const;
    expect(dateTime.parseDate("Apr", options).error).toBeNull();
    expect(dateTime.parseDate("Apri 22", options).error).toBe("month");
    expect(dateTime.parseDate("April 31,", options).error).toBe("day");
    expect(dateTime.parseDate("February 29, 2024", options).value).toBe(
      "2024-02-29",
    );
    expect(dateTime.maskDate("November 22, 20067", options)).toBeNull();
    expect(dateTime.maskDate("November @", options)).toBeNull();
  });
});

describe("dateTime timezones and hour cycles", () => {
  const STAMP = "2026-07-01T22:05:42.000Z";

  it.each([
    [
      "2026-07-01T00:00:00.000Z",
      "12:00 AM",
    ],
    [
      "2026-07-01T12:00:00.000Z",
      "12:00 PM",
    ],
  ])("distinguishes midnight and noon for %s", (value, expected) => {
    expect(
      dateTime.formatTime(value, {
        locale: "en",
        timeZone: "UTC",
        timeFormat: "12h",
        timeSecondsEnabled: false,
      }),
    ).toBe(expected);
  });

  it.each([
    [
      "24h",
      false,
      "22:05",
    ],
    [
      "24h",
      true,
      "22:05:42",
    ],
    [
      "12h",
      false,
      "10:05 PM",
    ],
    [
      "12h",
      true,
      "10:05:42 PM",
    ],
  ] as const)(
    "formats %s with seconds %s",
    (timeFormat, timeSecondsEnabled, expected) => {
      expect(
        dateTime.formatTime(STAMP, {
          locale: "en",
          timeZone: "UTC",
          timeFormat,
          timeSecondsEnabled,
        }),
      ).toBe(expected);
    },
  );

  it("handles midnight, timezone day boundaries and daylight saving", () => {
    expect(dateTime.getCalendarDate(new Date(STAMP), "Asia/Tokyo")).toBe(
      "2026-07-02",
    );
    const options = {
      locale: "en",
      timeZone: "America/New_York",
      timeFormat: "24h",
      timeSecondsEnabled: false,
    } as const;
    expect(dateTime.formatTime("2026-01-01T12:00:00.000Z", options)).toBe(
      "07:00",
    );
    expect(dateTime.formatTime("2026-07-01T12:00:00.000Z", options)).toBe(
      "08:00",
    );
    expect(
      dateTime.formatTime("2026-07-01T00:00:00.000Z", {
        ...options,
        timeZone: "UTC",
      }),
    ).toBe("00:00");
  });

  it("rejects invalid instants, zones and non-AD dates", () => {
    expect(dateTime.getCalendarDate(new Date("bad"), "UTC")).toBeNull();
    expect(
      dateTime.getCalendarDate(new Date(STAMP), "Mars/Unknown"),
    ).toBeNull();
    expect(
      dateTime.getCalendarDate(new Date("0000-01-01T12:00:00.000Z"), "UTC"),
    ).toBeNull();
    expect(
      dateTime.formatTime(STAMP, {
        locale: "en",
        timeZone: "Mars/Unknown",
        timeFormat: "24h",
        timeSecondsEnabled: false,
      }),
    ).toBeNull();
  });

  it("deduplicates supported zones and falls back if enumeration fails", () => {
    vi.spyOn(Intl, "supportedValuesOf").mockReturnValue([
      "UTC",
      "Europe/Moscow",
      "Mars/Unknown",
      "UTC",
    ]);
    expect(dateTime.getTimeZones()).toEqual([
      "Europe/Moscow",
      "UTC",
    ]);
    vi.mocked(Intl.supportedValuesOf).mockImplementation(() => {
      throw new RangeError("unsupported");
    });
    expect(dateTime.getTimeZones()).toContain("UTC");
    expect(dateTime.getTimeZones()).toContain("America/New_York");
  });
});
