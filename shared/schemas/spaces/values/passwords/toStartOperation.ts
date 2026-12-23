import z from "zod";

import { MAX_PASSWORD_ENTRIES } from "~~/shared/constants/spaces/values/passwords/limits.js";

import PasswordOperationSchema from "./operation.js";
import PasswordVaultInitialProtectionSchema from "./vaultInitialProtection.js";

/**
 * Start an import or key rotation with the expected number of entries.
 */
const PasswordOperationToStartSchema = PasswordOperationSchema.extend({
  kind: z.enum([
    "import",
    "rotate",
  ]),
  total: z.int().min(0).max(MAX_PASSWORD_ENTRIES),
  protection: PasswordVaultInitialProtectionSchema.nullable(),
});

export default PasswordOperationToStartSchema;
