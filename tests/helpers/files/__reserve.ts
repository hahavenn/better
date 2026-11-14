import type { FileUploadsResponse } from "~~/shared/apiResponses/files/uploads.js";
import type { FileMetadata } from "~~/shared/types/files.js";

import { FILE_ENDPOINTS } from "~~/shared/constants/files.js";

import ApiHelper from "~~/tests/helpers/api/index.js";

/**
 * Reserve valid independent originals through the public API.
 *
 * @param Cookie - Authenticated owner cookie
 * @param files - Ordered descriptors
 * @return Reserved originals
 */
export default async function (Cookie: string, files: FileMetadata[]) {
  const response = await ApiHelper.fetch(FILE_ENDPOINTS.UPLOADS, {
    method: "POST",
    headers: {
      Cookie,
    },
    body: JSON.stringify({
      files,
    }),
  });
  if (response.status !== 201) {
    throw new Error(`Reservation ${response.status}: ${await response.text()}`);
  }
  const result: FileUploadsResponse = await response.json();
  return result;
}
