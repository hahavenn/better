import type { DateFormat } from "~~/shared/types/users.js";

export type DateFormatOptions = {
  /**
   * Interface language for localized field order and textual month names.
   */
  locale: string;

  /**
   * Predefined presentation and input format; storage stays YYYY-MM-DD.
   */
  dateFormat: DateFormat;
};
