import { FILE_ENDPOINTS } from "~~/shared/constants/files.js";

import ApiHelper from "~~/tests/helpers/api/index.js";

/**
 * Send a valid tus chunk at the acknowledged source offset.
 *
 * @param Cookie - Authenticated owner cookie
 * @param id - Reserved upload
 * @param bytes - Complete body for this chunk
 * @param offset - Accepted server offset preceding this body
 * @return Acknowledged offset after the chunk
 */
export default async function (
  Cookie: string,
  id: string,
  bytes: Uint8Array,
  offset = 0,
) {
  const response = await ApiHelper.fetch(FILE_ENDPOINTS.TRANSPORT(id), {
    method: "PATCH",
    headers: {
      Cookie,
      "Content-type": "application/offset+octet-stream",
      "Tus-Resumable": "1.0.0",
      "Upload-Offset": String(offset),
    },
    body: new Blob([
      new Uint8Array(bytes),
    ]),
  });
  if (response.status !== 204) {
    throw new Error(`Transfer ${response.status}: ${await response.text()}`);
  }
  return Number(response.headers.get("Upload-Offset"));
}
