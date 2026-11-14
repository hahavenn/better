import type { FileMetadata } from "~~/shared/types/files.js";

import { FILE_ENDPOINTS } from "~~/shared/constants/files.js";

import ApiHelper from "~~/tests/helpers/api/index.js";

import bind from "./__bind.js";
import createBaseData from "./__createBaseData.js";
import reserve from "./__reserve.js";
import send from "./__send.js";

/**
 * Publish an independent original for tests whose subject is file consumption.
 *
 * @param Cookie - Authenticated owner cookie
 * @param bytes - Original bytes
 * @param overrides - Display metadata
 * @return Published original metadata
 */
export default async function (
  Cookie: string,
  bytes: Uint8Array,
  overrides: Partial<FileMetadata> = {},
) {
  const file = createBaseData({
    ...overrides,
    size: bytes.length,
  });
  await reserve(Cookie, [
    file,
  ]);
  await bind(Cookie, file.id, bytes);
  if (bytes.length > 0) {
    await send(Cookie, file.id, bytes);
  }
  const response = await ApiHelper.fetch(FILE_ENDPOINTS.FINISH(file.id), {
    method: "POST",
    headers: {
      Cookie,
    },
  });
  if (!response.ok) {
    throw new Error(`Publication ${response.status}: ${await response.text()}`);
  }
  return file;
}
