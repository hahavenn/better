import type { Ref, ShallowRef } from "vue";

import type { REPORT_TYPES } from "~~/shared/constants/errorReports.js";

/**
 * In-memory feedback retained by the owner when the dialog closes.
 *
 * @description
 * The type, text and originals survive retries. A successful submission
 * resets the draft and returns the category to error.
 */
export type ErrorReportDraft = {
  type: ShallowRef<(typeof REPORT_TYPES)[number]>;
  description: Ref<string>;
  files: ShallowRef<File[]>;
  isSubmitting: ShallowRef<boolean>;
  /**
   * Send the current draft once, including diagnostics from submission time.
   *
   * @return True only when the server accepted the submission
   */
  submit: () => Promise<boolean>;
};
