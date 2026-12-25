import z from "zod";

import {
  MAX_ACTION_LOG_ENTRIES,
  MAX_ERROR_REPORT_DESCRIPTION_LENGTH,
  REPORT_TYPES,
} from "~~/shared/constants/errorReports.js";

import ActionLogEntrySchema from "./action.js";
import ErrorReportRouteSchema from "./route.js";

/**
 * Anonymous feedback metadata accepted in JSON and multipart submissions.
 *
 * @description
 * The server assigns the initial workflow status. Older clients can omit
 * the category and the creation service then records an error report.
 */
const ErrorReportToCreateSchema = z.strictObject({
  actions: z.array(ActionLogEntrySchema).max(MAX_ACTION_LOG_ENTRIES),
  description: z
    .string()
    .trim()
    .min(1)
    .max(MAX_ERROR_REPORT_DESCRIPTION_LENGTH),
  route: ErrorReportRouteSchema,
  type: z.enum(REPORT_TYPES).optional(),
  screen: z.strictObject({
    devicePixelRatio: z.number().positive().finite(),
    height: z.number().int().positive(),
    width: z.number().int().positive(),
  }),
});
export default ErrorReportToCreateSchema;
