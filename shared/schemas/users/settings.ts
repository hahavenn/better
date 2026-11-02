import z from "zod";

import { SPACE_TYPES_TUPLE } from "~~/shared/constants/spaces/types.js";

const UserSettingsSchema = z.strictObject({
  acknowledgedSpaceTutorials: z
    .array(z.enum(SPACE_TYPES_TUPLE))
    .max(SPACE_TYPES_TUPLE.length)
    .refine(
      (spaceTypes) => new Set(spaceTypes).size === spaceTypes.length,
      "Acknowledged space tutorials must be unique",
    ),
  animationsDisabled: z.boolean(),
  infoToastsEnabled: z.boolean(),
  successToastsEnabled: z.boolean(),
});
export default UserSettingsSchema;
