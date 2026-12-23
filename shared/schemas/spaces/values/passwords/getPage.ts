import z from "zod";

import { MAX_PASSWORD_ENTRIES } from "~~/shared/constants/spaces/values/passwords/limits.js";

import PasswordIdSchema from "./_id.js";
import PasswordTimestampSchema from "./_timestamp.js";
import PasswordVaultAccessSchema from "./vaultAccess.js";

/**
 * Require a complete list for the table. Other projections support subsets.
 */
const PasswordPageQuerySchema = z
  .strictObject({
    access: PasswordVaultAccessSchema,
    projection: z.enum([
      "list",
      "login",
      "password",
      "full",
    ]),
    ids: z.array(PasswordIdSchema).min(1).max(MAX_PASSWORD_ENTRIES).nullable(),
    cursor: z
      .strictObject({
        updatedAt: PasswordTimestampSchema,
        id: PasswordIdSchema,
      })
      .nullable(),
    ascending: z.boolean(),
  })
  .refine(
    ({ projection, ids, cursor }) =>
      projection !== "list" || (ids === null && cursor === null),
  );

export default PasswordPageQuerySchema;
