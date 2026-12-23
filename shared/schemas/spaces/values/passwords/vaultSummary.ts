import z from "zod";

import { MAX_PASSWORD_ENTRIES } from "~~/shared/constants/spaces/values/passwords/limits.js";

import PasswordRevisionSchema from "./_revision.js";

/**
 * Allow the locked view to render counts without receiving entries or keys.
 */
const PasswordVaultSummarySchema = z.strictObject({
  contentRevision: PasswordRevisionSchema,
  count: z.int().min(0).max(MAX_PASSWORD_ENTRIES),
  generation: PasswordRevisionSchema,
  mode: z.enum([
    "server",
    "master",
  ]),
  wrappingRevision: PasswordRevisionSchema,
});

export default PasswordVaultSummarySchema;
