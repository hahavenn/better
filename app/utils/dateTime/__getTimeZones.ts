import isSupportedTimeZone from "~~/shared/helpers/dateTime/isSupportedTimeZone.js";

const FALLBACK_TIME_ZONES = [
  "UTC",
  "Europe/Moscow",
  "Europe/London",
  "Europe/Berlin",
  "America/New_York",
  "America/Los_Angeles",
  "Asia/Tokyo",
  "Asia/Kolkata",
  "Australia/Sydney",
  "Pacific/Auckland",
];

/**
 * List supported named timezones with a small fallback for older runtimes.
 *
 * @return Sorted supported names including UTC
 */
export default function (): string[] {
  let names = FALLBACK_TIME_ZONES;
  try {
    if (typeof Intl.supportedValuesOf === "function") {
      names = [
        "UTC",
        ...Intl.supportedValuesOf("timeZone"),
      ];
    }
  } catch {
    names = FALLBACK_TIME_ZONES;
  }
  return [
    ...new Set(names),
  ]
    .filter(isSupportedTimeZone)
    .sort((left, right) => left.localeCompare(right));
}
