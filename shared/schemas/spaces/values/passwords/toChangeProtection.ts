import PasswordKeyEnvelopeSchema from "./keyEnvelope.js";
import PasswordOperationSchema from "./operation.js";

/**
 * Update the key envelope without replacing the encrypted entries.
 */
const PasswordVaultToChangeProtectionSchema = PasswordOperationSchema.extend({
  envelope: PasswordKeyEnvelopeSchema.nullable(),
});

export default PasswordVaultToChangeProtectionSchema;
