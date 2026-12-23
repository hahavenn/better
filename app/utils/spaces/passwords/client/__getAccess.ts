import type {
  PasswordVaultAccess,
  PasswordVaultSummary,
} from "~~/shared/types/spaces/values/passwords/index.js";

import passwordCrypto from "~/utils/spaces/passwords/crypto/index.js";

/**
 * Capture the vault revisions and key for one request scope.
 *
 * @param data - Summary from the active protection response
 * @param key - Unwrapped data key, or null in server mode
 * @return Sensitive request data that must stay out of logs and stores
 */
export default function (
  data: PasswordVaultSummary,
  key: Uint8Array | null,
): PasswordVaultAccess {
  return {
    mode: data.mode,
    generation: data.generation,
    wrappingRevision: data.wrappingRevision,
    contentRevision: data.contentRevision,
    dek: key ? passwordCrypto.encodeBase64(key) : null,
  };
}
