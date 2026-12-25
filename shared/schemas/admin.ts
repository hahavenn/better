import z from "zod";

import { LOG_CATEGORIES, LOG_NAME_PATTERN } from "~~/shared/constants/admin.js";
import {
  REPORT_STATUSES,
  REPORT_TYPES,
} from "~~/shared/constants/errorReports.js";

import UserVerifyPasswordSchema from "~~/shared/schemas/users/verifyPassword.js";

const page = z.coerce.number().int().min(1).max(1_000_000).default(1);
const category = z.enum(LOG_CATEGORIES);
const file = z
  .string()
  .regex(LOG_NAME_PATTERN)
  .refine((name) => z.iso.date().safeParse(name.slice(0, 10)).success);
const id = z.uuidv4();
const password = UserVerifyPasswordSchema.shape.password;
const status = z.enum(REPORT_STATUSES);

/**
 * Strict input contracts for the administrative routes.
 *
 * @description
 * Page numbers start at one. Destructive requests carry a fresh password,
 * which the server verifies after checking current administrator access.
 */
const AdminSchemas = {
  /**
   * A date-based filename is unique only within its own category.
   */
  logFile: z.strictObject({
    category,
    file,
  }),
  /**
   * Require an explicit scope. Null filenames select the full category.
   * Only a pair of explicit nulls requests deletion across all categories.
   */
  clear: z
    .strictObject({
      category: category.nullable(),
      file: file.nullable(),
      password,
    })
    .refine((input) => input.category !== null || input.file === null),
  /**
   * Omitted filters include all workflow states and submission categories.
   */
  reports: z.strictObject({
    page,
    status: status.optional(),
    type: z.enum(REPORT_TYPES).optional(),
  }),
  /**
   * Update the feedback button and action logger default together.
   */
  reportSettings: z.strictObject({
    enabled: z.boolean(),
  }),
  /**
   * Only the report identifier is needed to load private diagnostics.
   */
  report: z.strictObject({
    id,
  }),
  /**
   * The original must belong to this report. Preview is opt-in.
   */
  attachment: z.strictObject({
    id,
    attachmentId: id,
    preview: z.literal("1").optional(),
  }),
  /**
   * The stored status must still match the previous value on update.
   */
  change: z.strictObject({
    id,
    status,
    previous: status,
  }),
  /**
   * Delete the selected report and its originals in one confirmed request.
   */
  remove: z.strictObject({
    id,
    password,
  }),
};
export default AdminSchemas;
