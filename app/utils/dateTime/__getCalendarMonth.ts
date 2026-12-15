import type { WeekStartsOn } from "~~/shared/types/users.js";

import calendarDateParts from "~/utils/dateTime/__calendarDateParts.js";
import shiftCalendarDate from "~/utils/dateTime/__shiftCalendarDate.js";

/**
 * Create a six-week calendar grid using a preferred first weekday.
 *
 * @param value - Any valid date in the requested month
 * @param locale - Interface language
 * @param weekStartsOn - Explicit first weekday or locale week rules
 * @return Weekday origin and canonical dates; null marks unsupported years
 */
export default function (
  value: string,
  locale: string,
  weekStartsOn: WeekStartsOn = "locale",
): {
  days: (string | null)[];
  firstDay: number;
} {
  let firstDay = weekStartsOn === "monday" ? 1 : 0;
  if (weekStartsOn === "locale") {
    const localeInfo = new Intl.Locale(locale) as Intl.Locale & {
      getWeekInfo?: () => {
        firstDay: number;
      };
      weekInfo?: {
        firstDay: number;
      };
    };
    firstDay =
      (localeInfo.getWeekInfo?.().firstDay ??
        localeInfo.weekInfo?.firstDay ??
        (locale.startsWith("ru") ? 1 : 7)) % 7;
  }
  const parts = calendarDateParts(value);
  if (!parts) {
    return {
      days: [],
      firstDay,
    };
  }
  const first = `${String(parts.year).padStart(4, "0")}-${String(parts.month).padStart(2, "0")}-01`;
  const offset =
    (new Date(`${first}T12:00:00.000Z`).getUTCDay() - firstDay + 7) % 7;
  return {
    firstDay,
    days: Array.from(
      {
        length: 42,
      },
      (_, index) => shiftCalendarDate(first, index - offset),
    ),
  };
}
