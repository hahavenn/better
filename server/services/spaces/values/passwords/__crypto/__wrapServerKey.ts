import keyRing from "~~/server/utils/passwords/keyRing.js";
import context from "~~/shared/helpers/spaces/values/passwords/context.js";

import seal from "./__seal.js";

/**
 * Wrap a data key under the active server key.
 *
 * @param id - Immutable vault encryption context
 * @param dataKey - Caller-owned data key
 * @return Wrapped key, nonce and server key ID
 */
export default function (id: string, dataKey: Buffer) {
  const { keyId, key } = keyRing();

  try {
    return {
      keyId,
      ...seal(Buffer.from(dataKey), key, context("server", id, keyId)),
    };
  } finally {
    key.fill(0);
  }
}
