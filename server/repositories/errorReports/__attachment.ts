import { and, eq } from "drizzle-orm";

import type { AdminInput } from "~~/shared/types/admin.js";

import adminResult from "~~/server/utils/adminResult.js";
import CustomError from "~~/shared/helpers/error/customError.js";

import { errorReportAttachmentsTable as files } from "~~/server/db/schemas/errorReportAttachments.js";

import db from "~~/server/db/index.js";

/**
 * Resolve an original only within its requested parent.
 *
 * @param input - Parent report UUID and original UUID
 * @return Metadata for the matching pair or a not-found error
 */
export default function (input: AdminInput<"attachment">) {
  return adminResult(async () => {
    const [file] = await db
      .select()
      .from(files)
      .where(
        and(eq(files.id, input.attachmentId), eq(files.reportId, input.id)),
      );
    if (!file) {
      throw CustomError.create({
        code: CustomError.codes.NOT_FOUND,
        message: "Attachment not found",
      });
    }
    return file;
  });
}
