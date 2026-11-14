import type { CustomErrorType } from "~~/shared/helpers/error/customError.js";
import type { FileUpload } from "~~/shared/types/files.js";

import { UPLOAD_EXPIRATION_MS } from "~~/shared/constants/files.js";

import FilesRepository from "~~/server/repositories/files/index.js";

import __consumerAdapterMap from "./__consumers/_.js";
import __describeUpload from "./__describeUpload.js";

/**
 * List unfinished uploads available to the current owner.
 *
 * @description
 * Expired uploads and destinations without a registered/live consumer are
 * excluded. Feature access checks are batched per consumer.
 *
 * @param userId - Authenticated owner
 *
 * @return Recoverable uploads with disk offsets or an infrastructure/identity
 * error
 */
export default async function (userId: string): Promise<
  | {
      data: FileUpload[];
      error?: never;
    }
  | {
      data?: never;
      error: CustomErrorType;
    }
> {
  const result = await FilesRepository.list(userId);
  if (result.error) {
    return {
      error: result.error,
    };
  }
  const rows = result.data.filter(
    (row) => Date.parse(row.updatedAt) + UPLOAD_EXPIRATION_MS >= Date.now(),
  );
  const groups = new Map<string, string[]>();
  for (const row of rows) {
    if (row.consumer !== null) {
      const ids = groups.get(row.consumer) ?? [];
      ids.push(row.id);
      groups.set(row.consumer, ids);
    }
  }
  const accessResults = await Promise.all(
    [
      ...groups,
    ].map(async ([key, ids]) => {
      const adapter = __consumerAdapterMap.get(key);
      return adapter
        ? await adapter.getAccessibleUploadIds(userId, ids)
        : {
            data: [],
          };
    }),
  );
  const accessible = new Set<string>();
  for (const access of accessResults) {
    if (access.error) {
      return {
        error: access.error,
      };
    }
    for (const id of access.data) {
      accessible.add(id);
    }
  }
  const uploads = await Promise.all(
    rows
      .filter((row) => row.consumer === null || accessible.has(row.id))
      .map(__describeUpload),
  );
  const data: FileUpload[] = [];
  for (const upload of uploads) {
    if (upload.error) {
      return {
        error: upload.error,
      };
    }
    data.push(upload.data);
  }
  return {
    data,
  };
}
