/**
 * Resolve the calendar date of an instant in a named timezone.
 *
 * @param date - Instant to convert
 * @param timeZone - Display timezone; omitted uses the runtime default
 * @return Canonical AD calendar date, or null outside the supported range
 */
export default function (date: Date, timeZone?: string): string | null {
  if (!Number.isFinite(date.getTime())) {
    return null;
  }
  try {
    const parts = new Intl.DateTimeFormat("en", {
      calendar: "gregory",
      numberingSystem: "latn",
      timeZone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      era: "short",
    }).formatToParts(date);
    const get = (type: Intl.DateTimeFormatPartTypes) =>
      parts.find((part) => part.type === type)?.value ?? "";
    const year = get("year");
    if (get("era") !== "AD" || Number(year) > 9999) {
      return null;
    }
    return `${year.padStart(4, "0")}-${get("month")}-${get("day")}`;
  } catch {
    return null;
  }
}
