import z from "zod";

import PasswordIdSchema from "./_id.js";
import PasswordVaultAccessSchema from "./vaultAccess.js";

/**
 * Identify a vault operation for status, cancellation and write requests.
 */
const PasswordOperationSchema = z.strictObject({
  access: PasswordVaultAccessSchema,
  operationId: PasswordIdSchema,
});

export default PasswordOperationSchema;
