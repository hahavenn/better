import PasswordKeyBytesSchema from "./_keyBytes.js";
import PasswordVaultSummarySchema from "./vaultSummary.js";

/**
 * Carry the expected revisions and request-scoped data key.
 *
 * @description
 * The service checks the key against the stored mode. Server mode requires a
 * null key.
 */
const PasswordVaultAccessSchema = PasswordVaultSummarySchema.omit({
  count: true,
}).extend({
  dek: PasswordKeyBytesSchema.nullable(),
});

export default PasswordVaultAccessSchema;
