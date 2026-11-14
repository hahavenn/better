import { FILE_ENDPOINTS } from "~~/shared/constants/files.js";

import ApiHelper from "~~/tests/helpers/api/index.js";

import fingerprint from "./__fingerprint.js";

/**
 * Bind the identity of a valid original before sending bytes.
 *
 * @param Cookie - Authenticated owner cookie
 * @param id - Reserved upload
 * @param bytes - Original source bytes
 */
export default async function (Cookie: string, id: string, bytes: Uint8Array) {
  const response = await ApiHelper.fetch(FILE_ENDPOINTS.FINGERPRINT(id), {
    method: "PUT",
    headers: {
      Cookie,
    },
    body: JSON.stringify({
      fingerprint: fingerprint(bytes),
    }),
  });
  if (!response.ok) {
    throw new Error(`Identity ${response.status}: ${await response.text()}`);
  }
}
