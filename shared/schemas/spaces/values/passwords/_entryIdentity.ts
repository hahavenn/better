import z from "zod";

import PasswordIdSchema from "./_id.js";
import PasswordRevisionSchema from "./_revision.js";

/**
 * Identify a stored entry and the version the caller expects.
 */
const PasswordEntryIdentitySchema = z.strictObject({
  id: PasswordIdSchema,

  version: PasswordRevisionSchema,
});

export default PasswordEntryIdentitySchema;
