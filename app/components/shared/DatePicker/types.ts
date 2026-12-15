import type { UiDatePickerProps } from "~/components/ui/DatePicker/types.js";

/**
 * Configure date entry while account preferences control its presentation.
 *
 * @description
 * The wrapper supplies the interface locale, date format, first weekday and
 * today's date in the selected timezone; consumers supply field constraints.
 */
export type DatePickerProps = Omit<
  UiDatePickerProps,
  "locale" | "dateFormat" | "today" | "weekStartsOn"
>;
