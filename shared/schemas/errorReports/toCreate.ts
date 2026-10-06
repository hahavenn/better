import z from "zod";

import {
  MAX_ACTION_LOG_ENTRIES,
  MAX_ERROR_REPORT_DESCRIPTION_LENGTH,
} from "~~/shared/constants/errorReports.js";

import ActionLogEntrySchema from "./action.js";
import ErrorReportRouteSchema from "./route.js";

const ErrorReportToCreateSchema = z.strictObject({
  actions: z.array(ActionLogEntrySchema).max(MAX_ACTION_LOG_ENTRIES),
  description: z
    .string()
    .trim()
    .min(1)
    .max(MAX_ERROR_REPORT_DESCRIPTION_LENGTH),
  route: ErrorReportRouteSchema,
  screen: z.strictObject({
    devicePixelRatio: z.number().positive().finite(),
    height: z.number().int().positive(),
    width: z.number().int().positive(),
  }),
});
export default ErrorReportToCreateSchema;
