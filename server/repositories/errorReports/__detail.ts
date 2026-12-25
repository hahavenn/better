import { eq } from "drizzle-orm";

import type { AdminInput } from "~~/shared/types/admin.js";
import type { ActionLogEntry } from "~~/shared/types/errorReports.js";

import adminResult from "~~/server/utils/adminResult.js";
import CustomError from "~~/shared/helpers/error/customError.js";

import { errorReportAttachmentsTable as files } from "~~/server/db/schemas/errorReportAttachments.js";
import { errorReportsTable as reports } from "~~/server/db/schemas/errorReports.js";

import db from "~~/server/db/index.js";

/**
 * Read a report and the metadata of its private originals.
 *
 * @param input - Report UUID selected in the administrator inbox
 * @return Submission, decoded actions and original file metadata
 */
export default function (input: AdminInput<"report">) {
  return adminResult(async () => {
    const [report] = await db
      .select()
      .from(reports)
      .where(eq(reports.id, input.id));
    if (!report) {
      throw CustomError.create({
        code: CustomError.codes.NOT_FOUND,
        message: "Report not found",
      });
    }
    const attachments = await db
      .select({
        id: files.id,
        name: files.name,
        size: files.size,
        mime: files.mime,
      })
      .from(files)
      .where(eq(files.reportId, input.id));
    const { value, ...summary } = report;
    return {
      ...summary,
      attachments,
      actions: JSON.parse(value) as ActionLogEntry[],
    };
  });
}
