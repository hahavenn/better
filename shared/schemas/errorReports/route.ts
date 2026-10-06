import z from "zod";

import { MAX_ACTION_LOG_ROUTE_LENGTH } from "~~/shared/constants/errorReports.js";
import { UUID_V4_REGEX } from "~~/shared/constants/regexes.js";

const ErrorReportRouteSchema = z
  .string()
  .max(MAX_ACTION_LOG_ROUTE_LENGTH)
  .startsWith("/")
  .refine((route) => !(route.includes("?") || route.includes("#")))
  .refine(
    (route) => !route.split("/").some((segment) => UUID_V4_REGEX.test(segment)),
  );
export default ErrorReportRouteSchema;
