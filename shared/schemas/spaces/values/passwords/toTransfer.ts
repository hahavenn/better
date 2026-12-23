import z from "zod";

import PasswordEntryIdentitiesSchema from "./_entryIdentities.js";
import PasswordIdSchema from "./_id.js";
import PasswordOperationSchema from "./operation.js";
import PasswordVaultAccessSchema from "./vaultAccess.js";

/**
 * Bind the selected entries to one destination vault and its access data.
 */
const PasswordEntriesToTransferSchema = PasswordOperationSchema.extend({
  entries: PasswordEntryIdentitiesSchema,
  target: z.strictObject({
    id: PasswordIdSchema,
    access: PasswordVaultAccessSchema,
  }),
  move: z.boolean(),
});

export default PasswordEntriesToTransferSchema;
