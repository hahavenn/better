/**
 * Check that a named timezone can be resolved by this runtime.
 *
 * @param value - IANA timezone identifier, including UTC
 * @return Whether the identifier is named and supported
 */
export default function (value: string): boolean {
  if (value.length > 100 || (value !== "UTC" && !value.includes("/"))) {
    return false;
  }
  try {
    new Intl.DateTimeFormat("en", {
      timeZone: value,
    }).format(0);
    return true;
  } catch {
    return false;
  }
}
