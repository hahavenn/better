import type { AdminInput } from "~~/shared/types/admin.js";

import { ERROR_REPORT_STORAGE_NAMESPACE } from "~~/server/constants/errorReports.js";

import storage from "~~/server/utils/files/attachments/index.js";

import repository from "~~/server/repositories/errorReports/index.js";

/**
 * Reclaim private bytes after deleting report metadata.
 *
 * @param input - Confirmed report UUID without the supplied password
 * @return Cleanup state after deletion or a persistence failure
 */
export default async function (input: Pick<AdminInput<"remove">, "id">) {
  const result = await repository.remove(input);
  if (result.error) {
    return result;
  }
  try {
    await storage.remove(ERROR_REPORT_STORAGE_NAMESPACE, input.id);
    return {
      data: {
        cleanupPending: false,
      },
    };
  } catch {
    // Periodic reconciliation retries removal of unreferenced originals.
    return {
      data: {
        cleanupPending: true,
      },
    };
  }
}
