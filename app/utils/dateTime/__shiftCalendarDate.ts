import calendarDateParts from "~/utils/dateTime/__calendarDateParts.js";

/**
 * Move by calendar months and days, clamping month anniversaries.
 *
 * @param value - Canonical source date
 * @param days - Signed calendar-day offset
 * @param months - Signed calendar-month offset
 * @return Canonical result, or null outside years 0001 through 9999
 */
export default function (value: string, days = 0, months = 0): string | null {
  const parts = calendarDateParts(value);
  if (!parts) {
    return null;
  }
  const date = new Date(`${value}T12:00:00.000Z`);
  date.setUTCDate(1);
  date.setUTCMonth(date.getUTCMonth() + months);
  const last = new Date(date.getTime());
  last.setUTCMonth(last.getUTCMonth() + 1, 0);
  date.setUTCDate(Math.min(parts.day, last.getUTCDate()) + days);
  if (date.getUTCFullYear() < 1 || date.getUTCFullYear() > 9999) {
    return null;
  }
  return date.toISOString().slice(0, 10);
}
