import type { DateTimePreferences } from "~~/shared/types/users.js";

import formatDate from "~/utils/dateTime/__formatDate.js";
import formatTime from "~/utils/dateTime/__formatTime.js";
import getCalendarDate from "~/utils/dateTime/__getCalendarDate.js";

type RelativeLabels = {
  monthAgo: string;
  today: string;
  yearAgo: string;
  yesterday: string;
};

type FormatTimestampOptions = {
  locale: string;
  now?: Date;
  relativeLabels: RelativeLabels;
  preferences?: Partial<DateTimePreferences>;
  timeZone?: string;
};

type FormattedTimestamp = {
  date: string;
  relative: string | null;
  time: string;
};

const MILLISECONDS_PER_DAY = 24 * 60 * 60 * 1000;

/**
 * Convert an anchored display-calendar date to a day ordinal.
 *
 * @param date - Display date anchored to UTC noon
 * @return Integer identifying the display calendar day
 */
function __calendarDayOrdinal(date: Date): number {
  return Math.floor(date.getTime() / MILLISECONDS_PER_DAY);
}

/**
 * Get the last valid day number of a calendar month.
 *
 * @param year - Full calendar year
 * @param month - Zero-based calendar month
 * @return Last day number in the month
 */
function __daysInMonth(year: number, month: number): number {
  const date = new Date(0);
  date.setUTCFullYear(year, month + 1, 0);
  return date.getUTCDate();
}

/**
 * Count completed calendar months between anchored display dates.
 *
 * @description
 * The anniversary day is clamped to the last day of the target month, so a
 * timestamp from January 31 reaches one completed month on February 28 (or
 * February 29 in a leap year).
 *
 * @param timestamp - Earlier timestamp
 * @param now - Current timestamp
 * @return Number of completed display-calendar months
 */
function __completedCalendarMonths(timestamp: Date, now: Date): number {
  let months =
    (now.getUTCFullYear() - timestamp.getUTCFullYear()) * 12 +
    now.getUTCMonth() -
    timestamp.getUTCMonth();
  const anniversaryDay = Math.min(
    timestamp.getUTCDate(),
    __daysInMonth(now.getUTCFullYear(), now.getUTCMonth()),
  );

  if (now.getUTCDate() < anniversaryDay) {
    months -= 1;
  }

  return months;
}

/**
 * Count completed calendar years between anchored display dates.
 *
 * @description
 * A February 29 anniversary is clamped to February 28 in non-leap years.
 *
 * @param timestamp - Earlier timestamp
 * @param now - Current timestamp
 * @return Number of completed display-calendar years
 */
function __completedCalendarYears(timestamp: Date, now: Date): number {
  let years = now.getUTCFullYear() - timestamp.getUTCFullYear();
  const anniversaryDay = Math.min(
    timestamp.getUTCDate(),
    __daysInMonth(now.getUTCFullYear(), timestamp.getUTCMonth()),
  );
  const anniversaryNotReached =
    now.getUTCMonth() < timestamp.getUTCMonth() ||
    (now.getUTCMonth() === timestamp.getUTCMonth() &&
      now.getUTCDate() < anniversaryDay);

  if (anniversaryNotReached) {
    years -= 1;
  }

  return years;
}

/**
 * Format an ISO timestamp for display with a localized calendar-age label.
 *
 * @description
 * Relative age uses the display timezone's calendar. Dates two to thirty
 * days old use days; older dates use completed calendar months and years.
 * Future timestamps keep the exact date and time but omit relative text.
 *
 * @param timestamp - Valid ISO timestamp to format
 * @param options - Locale, labels, preferences, display timezone and current time
 * @return Localized date and time parts plus relative text when applicable
 */
export default function formatTimestamp(
  timestamp: string,
  options: FormatTimestampOptions,
): FormattedTimestamp {
  const timeZone =
    options.timeZone ?? options.preferences?.timeZone ?? undefined;
  const instant = new Date(timestamp);
  const currentInstant = options.now ?? new Date();
  const calendarDate = getCalendarDate(instant, timeZone);
  const calendarNow = getCalendarDate(currentInstant, timeZone);
  const formattedDate = calendarDate
    ? formatDate(calendarDate, {
        locale: options.locale,
        dateFormat: options.preferences?.dateFormat ?? "locale",
      })
    : null;
  const formattedTime = formatTime(timestamp, {
    locale: options.locale,
    timeZone,
    timeFormat: options.preferences?.timeFormat ?? "locale",
    timeSecondsEnabled: options.preferences?.timeSecondsEnabled ?? false,
  });
  if (!(calendarDate && calendarNow && formattedDate && formattedTime)) {
    return {
      date: "—",
      time: "—",
      relative: null,
    };
  }
  const date = new Date(`${calendarDate}T12:00:00.000Z`);
  const now = new Date(`${calendarNow}T12:00:00.000Z`);
  if (
    instant.getTime() > currentInstant.getTime() ||
    options.preferences?.relativeDatesEnabled === false
  ) {
    return {
      date: formattedDate,
      relative: null,
      time: formattedTime,
    };
  }

  const dayDifference = __calendarDayOrdinal(now) - __calendarDayOrdinal(date);
  let relative: string;

  if (dayDifference === 0) {
    relative = options.relativeLabels.today;
  } else if (dayDifference === 1) {
    relative = options.relativeLabels.yesterday;
  } else if (dayDifference <= 30) {
    relative = new Intl.RelativeTimeFormat(options.locale, {
      numeric: "always",
    }).format(-dayDifference, "day");
  } else {
    const completedMonths = __completedCalendarMonths(date, now);

    if (completedMonths < 2) {
      relative = options.relativeLabels.monthAgo;
    } else if (completedMonths < 12) {
      relative = new Intl.RelativeTimeFormat(options.locale, {
        numeric: "always",
      }).format(-completedMonths, "month");
    } else {
      const completedYears = __completedCalendarYears(date, now);
      relative =
        completedYears < 2
          ? options.relativeLabels.yearAgo
          : new Intl.RelativeTimeFormat(options.locale, {
              numeric: "always",
            }).format(-completedYears, "year");
    }
  }

  return {
    date: formattedDate,
    relative,
    time: formattedTime,
  };
}
