import type { TimeFormat } from "~~/shared/types/users.js";

/**
 * Format an instant using the preferred hour cycle and seconds precision.
 *
 * @param value - ISO timestamp
 * @param options - Locale, hour preference, precision and timezone
 * @return Exact time, or null for invalid input or an unsupported timezone
 */
export default function (
  value: string,
  options: {
    locale: string;
    timeFormat: TimeFormat;
    timeSecondsEnabled: boolean;
    timeZone?: string | undefined;
  },
): string | null {
  const date = new Date(value);
  if (!Number.isFinite(date.getTime())) {
    return null;
  }
  try {
    return new Intl.DateTimeFormat(options.locale, {
      numberingSystem: "latn",
      timeZone: options.timeZone,
      hour: options.timeFormat === "12h" ? "numeric" : "2-digit",
      minute: "2-digit",
      second: options.timeSecondsEnabled ? "2-digit" : undefined,
      hourCycle:
        options.timeFormat === "24h"
          ? "h23"
          : options.timeFormat === "12h"
            ? "h12"
            : undefined,
    }).format(date);
  } catch {
    return null;
  }
}
