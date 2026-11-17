/**
 * Keep profile entries with a nonempty value independently of their label.
 *
 * @param entry - Email, phone or link entry to inspect
 * @return Whether the value contains any non-whitespace text
 */
export default function (entry: { value: string }): boolean {
  return entry.value.trim().length > 0;
}
