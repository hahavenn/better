import type z from "zod";

import UserCredentialsSchema from "~~/shared/schemas/users/credentials.js";

import type { ValidatorResult } from "~~/shared/types/validators.js";

/**
 * Validate user credentials
 * @param credentials `username` and `password` to validate
 */
export default function(
  credentials: unknown
): ValidatorResult<z.infer<typeof UserCredentialsSchema>> {
  const parsed = UserCredentialsSchema.safeParse(credentials);

  if(!parsed.success || !parsed.data) {
    return { error: parsed.error?.issues[0]?.message ?? "Incorrect user credentials" }
  }

  return { data: parsed.data }
}