import type { CustomErrorType } from "~~/shared/helpers/error/customError.js";
import type { FileUpload } from "~~/shared/types/files.js";

import __describeUpload from "./__describeUpload.js";
import __getUpload from "./__getUpload.js";

/**
 * Read an authorized upload with its accepted byte offset.
 *
 * @description
 * Used before tus access to enforce ownership, live destination and expiry.
 *
 * @param userId - Authenticated owner
 * @param id - File or upload resource UUID
 *
 * @return Public upload or its access, expiry or identity error
 */
export default async function (
  userId: string,
  id: string,
): Promise<
  | {
      data: FileUpload;
      error?: never;
    }
  | {
      data?: never;
      error: CustomErrorType;
    }
> {
  const result = await __getUpload(userId, id);
  if (result.error) {
    return {
      error: result.error,
    };
  }
  return await __describeUpload(result.data);
}
