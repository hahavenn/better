import type { CustomErrorType } from "~~/shared/helpers/error/customError.js";

import FilesRepository from "~~/server/repositories/files/index.js";

/**
 * Refresh activity after a tus write.
 *
 * @description
 * Only unpublished reservations are updated by the repository.
 *
 * @param id - Authorized upload UUID
 *
 * @return Confirmation or a repository error
 */
export default async function (id: string): Promise<
  | {
      data: null;
      error?: never;
    }
  | {
      data?: never;
      error: CustomErrorType;
    }
> {
  const result = await FilesRepository.touch(id);
  if (result.error) {
    return {
      error: result.error,
    };
  }
  return {
    data: null,
  };
}
