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
};

type FormattedTimestamp = {
  date: string;
  relative: string | null;
  time: string;
};

const MILLISECONDS_PER_DAY = 24 * 60 * 60 * 1000;

/**
 * Convert a local calendar date to a timezone-independent day ordinal.
 *
 * @param date - Date whose local calendar fields are converted
 * @return Integer identifying the local calendar day
 */
function __calendarDayOrdinal(date: Date): number {
  return (
    Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) /
    MILLISECONDS_PER_DAY
  );
}

/**
 * Get the last valid day number of a calendar month.
 *
 * @param year - Full calendar year
 * @param month - Zero-based calendar month
 * @return Last day number in the month
 */
function __daysInMonth(year: number, month: number): number {
  return new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
}

/**
 * Count completed calendar months between two local dates.
 *
 * @description
 * The anniversary day is clamped to the last day of the target month, so a
 * timestamp from January 31 reaches one completed month on February 28 (or
 * February 29 in a leap year).
 *
 * @param timestamp - Earlier timestamp
 * @param now - Current timestamp
 * @return Number of completed local calendar months
 */
function __completedCalendarMonths(timestamp: Date, now: Date): number {
  let months =
    (now.getFullYear() - timestamp.getFullYear()) * 12 +
    now.getMonth() -
    timestamp.getMonth();
  const anniversaryDay = Math.min(
    timestamp.getDate(),
    __daysInMonth(now.getFullYear(), now.getMonth()),
  );

  if (now.getDate() < anniversaryDay) {
    months -= 1;
  }

  return months;
}

/**
 * Count completed calendar years between two local dates.
 *
 * @description
 * A February 29 anniversary is clamped to February 28 in non-leap years.
 *
 * @param timestamp - Earlier timestamp
 * @param now - Current timestamp
 * @return Number of completed local calendar years
 */
function __completedCalendarYears(timestamp: Date, now: Date): number {
  let years = now.getFullYear() - timestamp.getFullYear();
  const anniversaryDay = Math.min(
    timestamp.getDate(),
    __daysInMonth(now.getFullYear(), timestamp.getMonth()),
  );
  const anniversaryNotReached =
    now.getMonth() < timestamp.getMonth() ||
    (now.getMonth() === timestamp.getMonth() && now.getDate() < anniversaryDay);

  if (anniversaryNotReached) {
    years -= 1;
  }

  return years;
}

/**
 * Format an ISO timestamp for display with a localized calendar-age label.
 *
 * @description
 * Relative age is based on the runtime's local calendar. Dates two to thirty
 * days old use days; older dates use completed calendar months and years.
 * Future timestamps keep the exact date and time but omit relative text.
 *
 * @param timestamp - Valid ISO timestamp to format
 * @param options - Locale, localized singular labels, and optional current time
 * @return Localized date and time parts plus relative text when applicable
 */
export default function formatTimestamp(
  timestamp: string,
  options: FormatTimestampOptions,
): FormattedTimestamp {
  const date = new Date(timestamp);
  const now = options.now ?? new Date();
  const formattedDate = new Intl.DateTimeFormat(options.locale, {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  }).format(date);
  const formattedTime = new Intl.DateTimeFormat(options.locale, {
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);

  if (date.getTime() > now.getTime()) {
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
