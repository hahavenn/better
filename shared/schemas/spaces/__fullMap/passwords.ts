import z from "zod";

import { SPACE_TYPES } from "~~/shared/constants/spaces/types.js";

import SpaceBaseSchema from "../_.js";
import PasswordVaultSummarySchema from "../values/passwords/vaultSummary.js";

export default z.strictObject({
  ...SpaceBaseSchema.shape,
  type: z.literal(SPACE_TYPES.PASSWORDS),
  settings: z.null(),
  values: PasswordVaultSummarySchema,
});
