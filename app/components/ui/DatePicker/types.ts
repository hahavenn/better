import type { DateFormat, WeekStartsOn } from "~~/shared/types/users.js";

/**
 * Configure a calendar picker with manual date entry.
 *
 * @description
 * The required model is a canonical YYYY-MM-DD calendar date or null.
 * Display settings are supplied explicitly by the consumer. Month and year
 * menus navigate the calendar; choosing a day commits the date. The year menu
 * covers the current year and 149 previous years within min/max; a viewed year
 * outside that shortcut range remains available. Days follow the chosen month,
 * leap year and min/max bounds.
 */
export type UiDatePickerProps = {
  /**
   * Locale used for date text and calendar labels.
   *
   * @description
   * Also determines the input pattern when dateFormat is "locale" or "long".
   * Determines the first weekday when weekStartsOn is "locale".
   */
  locale: string;

  /**
   * First weekday for headers, the date grid and Home/End navigation.
   *
   * @description
   * Locale follows the interface language's week rules. Monday and sunday
   * override the order independently of the language used for weekday labels.
   *
   * @default "locale"
   */
  weekStartsOn?: WeekStartsOn | undefined;

  /**
   * Format used to display and parse the manually entered date.
   *
   * @description
   * An invalid draft retains its original format when this prop changes.
   * The model always uses YYYY-MM-DD regardless of this setting.
   * The placeholder names the day, month and year in the selected order with
   * that format's separators, using the interface language for the field names.
   * Numeric formats insert separators during entry and preserve explicit field
   * boundaries. Unsupported characters and excess field digits are rejected.
   * Textual dates allow localized month/literal characters up to the longest
   * formatted date; replacements and deletions remain available in a full field.
   * Each filled field reports errors without waiting for the entire date:
   * two digits for day/month and four for year. Textual months are complete at
   * an exact name or the next literal. Day limits use the known month/year;
   * unknown years allow February 29. Bounds use completed higher-order fields.
   * Unfinished drafts remain invalid for saving, with no error for partial fields.
   */
  dateFormat: DateFormat;

  /**
   * Accessible name for the date field and calendar dialog.
   *
   * @description
   * Remains available to assistive technology when labelVisible is false.
   */
  label: string;

  /**
   * Show the field label visually.
   *
   * @default true
   */
  labelVisible?: boolean | undefined;

  /**
   * Browser autofill purpose forwarded to the text field.
   *
   * @default "off"
   */
  autocomplete?: string | undefined;

  /**
   * Disable date entry and calendar interaction, closing an open calendar.
   *
   * @default false
   */
  disabled?: boolean | undefined;

  /**
   * External error shown in preference to the date-validation message.
   *
   * @description
   * Null or undefined leaves internal validation feedback visible.
   * This message does not change the inputState payload's valid flag.
   */
  error?: string | null | undefined;

  /**
   * Other endpoint of a paired picker in canonical YYYY-MM-DD form.
   *
   * @description
   * Open an empty field on this day and highlight the inclusive interval
   * once both endpoints are set. Only the model belongs to this field.
   * Use min or max separately to constrain selection. Null, omitted and
   * invalid anchors leave the picker in single-date mode.
   */
  rangeAnchor?: string | null | undefined;

  /**
   * Inclusive minimum date in canonical YYYY-MM-DD form.
   *
   * @description
   * An omitted or invalid value falls back to 0001-01-01. Dates below the
   * bound are disabled in the calendar and rejected during manual entry.
   */
  min?: string | undefined;

  /**
   * Inclusive maximum date in canonical YYYY-MM-DD form.
   *
   * @description
   * An omitted or invalid value falls back to 9999-12-31. Dates above the
   * bound are disabled in the calendar and rejected during manual entry.
   */
  max?: string | undefined;

  /**
   * Today's calendar date in canonical YYYY-MM-DD form.
   *
   * @description
   * Controls the today marker and initial view when no date is selected.
   * When omitted, the device's local date is read on mount and opening.
   * Supply this prop to follow an application-selected timezone.
   */
  today?: string | undefined;
};

/**
 * Report the visible text draft through the inputState event.
 *
 * @description
 * Emitted initially and whenever draft validity or dirty state changes.
 * Allows a parent form to track invalid input without changing its model.
 */
export type UiDatePickerInputState = {
  /**
   * Whether visible text differs from the formatted current model.
   *
   * @description
   * Can be true for an unfinished draft while the model remains unchanged.
   */
  dirty: boolean;

  /**
   * Whether the draft is empty or parses to a date within min and max.
   *
   * @description
   * Reflects date parsing and bounds only; external errors remain the
   * parent form's responsibility. An empty draft represents a null model.
   */
  valid: boolean;
};
