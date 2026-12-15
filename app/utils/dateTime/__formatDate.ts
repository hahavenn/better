import type { DateFormatOptions } from "~/types/dateTime.js";

import calendarDateParts from "~/utils/dateTime/__calendarDateParts.js";

/**
 * Format a timezone-free calendar date using a predefined preference.
 *
 * @param value - Canonical calendar date
 * @param options - Interface language and preferred format
 * @return Formatted date, or null for invalid input
 */
export default function (
  value: string,
  options: DateFormatOptions,
): string | null {
  if (!calendarDateParts(value)) {
    return null;
  }
  const [year = "", month = "", day = ""] = value.split("-");
  switch (options.dateFormat) {
    case "dd.MM.yyyy":
      return `${day}.${month}.${year}`;
    case "dd/MM/yyyy":
      return `${day}/${month}/${year}`;
    case "MM/dd/yyyy":
      return `${month}/${day}/${year}`;
    case "yyyy-MM-dd":
      return value;
    default: {
      const formatter = new Intl.DateTimeFormat(options.locale, {
        calendar: "gregory",
        numberingSystem: "latn",
        timeZone: "UTC",
        day: options.dateFormat === "long" ? "numeric" : "2-digit",
        month: options.dateFormat === "long" ? "long" : "2-digit",
        year: "numeric",
      });
      return formatter
        .formatToParts(new Date(`${value}T12:00:00.000Z`))
        .map((part) =>
          part.type === "year" ? part.value.padStart(4, "0") : part.value,
        )
        .join("");
    }
  }
}
