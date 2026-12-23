import z from "zod";

import { MAX_PASSWORD_ENTRIES } from "~~/shared/constants/spaces/values/passwords/limits.js";

import PasswordEntryIdentitySchema from "./_entryIdentity.js";

/**
 * Require a nonempty selection with one expected version per entry.
 */
const PasswordEntryIdentitiesSchema = z
  .array(PasswordEntryIdentitySchema)
  .min(1)
  .max(MAX_PASSWORD_ENTRIES)
  .refine((rows) => new Set(rows.map((row) => row.id)).size === rows.length);

export default PasswordEntryIdentitiesSchema;
