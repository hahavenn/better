import { logger } from "#imports";

import type { RepositoryResult } from "~~/server/types/repository.js";

import { ERROR_REPORT_STORAGE_NAMESPACE } from "~~/server/constants/errorReports.js";

import storage from "~~/server/utils/files/attachments/index.js";
import CustomError from "~~/shared/helpers/error/customError.js";

import ErrorReportsRepository from "~~/server/repositories/errorReports/index.js";

/**
 * Reconcile abandoned or parent-deleted report attachment originals.
 *
 * @return Completion or an infrastructure error; lookup failures retain bytes
 */
export default async function (): RepositoryResult<null> {
  try {
    await storage.collect(ERROR_REPORT_STORAGE_NAMESPACE, async (ids) => {
      const result = await ErrorReportsRepository.known(ids);
      if (result.error) {
        throw result.error;
      }
      return result.data;
    });
    return {
      data: null,
    };
  } catch (error) {
    if (CustomError.check(error)) {
      return {
        error,
      };
    }
    logger(error);
    return {
      error: {
        code: CustomError.codes.FATAL,
        message: "Report attachment cleanup failed",
      },
    };
  }
}
