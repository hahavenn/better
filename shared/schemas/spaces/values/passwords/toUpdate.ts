import PasswordEntryFieldsSchema from "./_.js";
import PasswordEntryIdentitySchema from "./_entryIdentity.js";
import PasswordOperationSchema from "./operation.js";

/**
 * Require the expected entry version and a complete set of replacement fields.
 */
const PasswordEntryToUpdateSchema = PasswordOperationSchema.extend({
  entry: PasswordEntryIdentitySchema,
  fields: PasswordEntryFieldsSchema,
});

export default PasswordEntryToUpdateSchema;
