const UNITS = [
  "byte",
  "kilobyte",
  "megabyte",
  "gigabyte",
  "terabyte",
] as const;

/**
 * Format decimal file sizes using the active locale.
 *
 * @param bytes - Nonnegative byte length
 * @param locale - Active application locale
 *
 * @return Localized size with a unit
 */
export default function (bytes: number, locale: string) {
  const index = Math.max(
    0,
    Math.min(
      UNITS.length - 1,
      bytes > 0 ? Math.floor(Math.log10(bytes) / 3) : 0,
    ),
  );
  return new Intl.NumberFormat(locale, {
    style: "unit",
    unit: UNITS[index] ?? "byte",
    unitDisplay: "short",
    maximumFractionDigits: 1,
  }).format(bytes / 1000 ** index);
}
