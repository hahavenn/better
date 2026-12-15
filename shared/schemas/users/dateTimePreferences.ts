import z from "zod";

import {
  DATE_FORMATS,
  TIME_FORMATS,
  WEEK_START_OPTIONS,
} from "~~/shared/constants/dateTime.js";

import isSupportedTimeZone from "~~/shared/helpers/dateTime/isSupportedTimeZone.js";

const DateTimePreferencesSchema = z.strictObject({
  dateFormat: z.enum(DATE_FORMATS),
  relativeDatesEnabled: z.boolean(),
  timeFormat: z.enum(TIME_FORMATS),
  timeSecondsEnabled: z.boolean(),
  timeZone: z
    .string()
    .min(1)
    .max(100)
    .refine(isSupportedTimeZone, "Unsupported named timezone")
    .nullable(),
  weekStartsOn: z.enum(WEEK_START_OPTIONS),
});
export default DateTimePreferencesSchema;
