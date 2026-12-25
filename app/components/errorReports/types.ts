import type { ErrorReportDraft } from "~/types/errorReports.js";

/**
 * Choose whether the form or its parent owns the submission state.
 */
export type ErrorReportFormProps = {
  /**
   * Reuse a parent-owned draft across dialog openings.
   *
   * @description
   * When omitted, the form owns the draft for its mounted lifetime and
   * uses its text model for the description.
   */
  draft?: ErrorReportDraft;
};
