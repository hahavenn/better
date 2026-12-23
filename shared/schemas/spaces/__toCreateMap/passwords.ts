import z from "zod";

import { SPACE_TYPES } from "~~/shared/constants/spaces/types.js";

import PasswordVaultInitialProtectionSchema from "../values/passwords/vaultInitialProtection.js";

export default z.strictObject({
  type: z.literal(SPACE_TYPES.PASSWORDS),
  settings: z.null(),
  values: PasswordVaultInitialProtectionSchema,
});
