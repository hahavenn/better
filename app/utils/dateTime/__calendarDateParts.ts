const CALENDAR_DATE_REGEX = /^(\d{4})-(\d{2})-(\d{2})$/;

/**
 * Read a real AD calendar date without normalizing invalid days.
 *
 * @param value - Canonical YYYY-MM-DD calendar date
 * @return Calendar fields, or null for an invalid date
 */
export default function (value: string): {
  year: number;
  month: number;
  day: number;
} | null {
  if (!CALENDAR_DATE_REGEX.test(value)) {
    return null;
  }
  const [year = 0, month = 0, day = 0] = value.split("-").map(Number);
  if (year < 1 || month < 1 || month > 12 || day < 1) {
    return null;
  }
  const date = new Date(`${value}T12:00:00.000Z`);
  if (
    !Number.isFinite(date.getTime()) ||
    date.toISOString().slice(0, 10) !== value
  ) {
    return null;
  }
  return {
    year,
    month,
    day,
  };
}
