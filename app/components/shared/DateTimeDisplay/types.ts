/**
 * Display a date or timestamp using the current user's preferences.
 *
 * @description
 * Locale, date/time formats, seconds and timezone come from application
 * settings. Calendar dates preserve their day regardless of timezone.
 */
export type DateTimeDisplayProps = {
  /**
   * Canonical date or timestamp to display, or null for an empty value.
   *
   * @description
   * For kind "date", use YYYY-MM-DD. For kind "timestamp", use the exact
   * UTC ISO form YYYY-MM-DDTHH:mm:ss.SSSZ. Invalid values show emptyLabel.
   */
  value: string | null;

  /**
   * Interpret the value as an instant or a timezone-independent date.
   *
   * @description
   * Timestamps use the selected timezone and appear after client mount.
   * Calendar dates render immediately and ignore mode and relative.
   *
   * @default "timestamp"
   */
  kind?: "timestamp" | "date";

  /**
   * Select which parts of a timestamp are displayed.
   *
   * @description
   * Applies only to kind "timestamp".
   *
   * @default "dateTime"
   */
  mode?: "date" | "time" | "dateTime";

  /**
   * Append a localized calendar-age label to a timestamp.
   *
   * @description
   * Requires relativeDatesEnabled in the user's settings. Future instants
   * omit the label; calendar age follows the selected display timezone.
   *
   * @default false
   */
  relative?: boolean;

  /**
   * Placeholder for an empty, invalid or not-yet-mounted timestamp value.
   *
   * @default "—"
   */
  emptyLabel?: string;
};
