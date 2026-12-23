import PasswordEntryIdentitiesSchema from "./_entryIdentities.js";
import PasswordOperationSchema from "./operation.js";

/**
 * Reject duplicate entry IDs within a single deletion request.
 */
const PasswordEntriesToDeleteSchema = PasswordOperationSchema.extend({
  entries: PasswordEntryIdentitiesSchema,
});

export default PasswordEntriesToDeleteSchema;
