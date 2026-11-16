import z from "zod";

import {
  MAX_ERROR_REPORT_FILE_BYTES,
  MAX_ERROR_REPORT_FILES,
} from "~~/shared/constants/errorReports.js";

import FileMetadataSchema from "~~/shared/schemas/files/metadata.js";

const ErrorReportAttachmentsSchema = z
  .array(
    FileMetadataSchema.omit({
      id: true,
    }).extend({
      size: z.number().int().nonnegative().max(MAX_ERROR_REPORT_FILE_BYTES),
    }),
  )
  .max(MAX_ERROR_REPORT_FILES);
export default ErrorReportAttachmentsSchema;
