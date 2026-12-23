import z from "zod";

import { MAX_PASSWORD_DESCRIPTION } from "~~/shared/constants/spaces/values/passwords/limits.js";

/**
 * Validate entry fields without trimming passwords or optional text.
 */
const PasswordEntryFieldsSchema = z.strictObject({
  // Match the editor’s UTF-16 limit even when a code point occupies two units.
  description: z
    .string()
    .refine((text) => text.length <= MAX_PASSWORD_DESCRIPTION),
  login: z.string(),
  password: z.string().min(1),
});

export default PasswordEntryFieldsSchema;
