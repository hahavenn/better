import PasswordKeyBytesSchema from "./_keyBytes.js";
import PasswordOperationSchema from "./operation.js";

/**
 * Complete a staged operation with the next key when needed.
 */
const PasswordOperationToCommitSchema = PasswordOperationSchema.extend({
  nextKey: PasswordKeyBytesSchema.nullable(),
});

export default PasswordOperationToCommitSchema;
