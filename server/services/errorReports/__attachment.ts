import type { AdminInput } from "~~/shared/types/admin.js";

import { ERROR_REPORT_STORAGE_NAMESPACE } from "~~/server/constants/errorReports.js";

import adminResult from "~~/server/utils/adminResult.js";
import storage from "~~/server/utils/files/attachments/index.js";

import repository from "~~/server/repositories/errorReports/index.js";

/**
 * Open an authorized original and transfer ownership to the response stream.
 *
 * @param input - Parent and original UUIDs from the protected request
 * @return Original name, media type and stream or a lookup failure
 */
export default async function (input: AdminInput<"attachment">) {
  const result = await repository.attachment(input);
  if (result.error) {
    return result;
  }
  const file = result.data;
  return adminResult(async () => {
    const handle = await storage.open(
      ERROR_REPORT_STORAGE_NAMESPACE,
      input.id,
      file.id,
      file.size,
    );
    return {
      name: file.name,
      mime: file.mime,
      stream: handle.createReadStream(),
    };
  });
}
