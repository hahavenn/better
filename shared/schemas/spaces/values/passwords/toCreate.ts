import PasswordEntryFieldsSchema from "./_.js";
import PasswordOperationSchema from "./operation.js";

/**
 * Validate a new entry in the current vault.
 */
const PasswordEntryToCreateSchema = PasswordOperationSchema.extend({
  fields: PasswordEntryFieldsSchema,
});

export default PasswordEntryToCreateSchema;
