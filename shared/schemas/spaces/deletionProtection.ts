import z from "zod";

import UserSchema from "../users/_.js";

/**
 * Change the deletion protection of a space.
 *
 * @description Enabling protection does not require credentials. Disabling
 * it requires the owner's current password in the same request.
 */
const SpaceDeletionProtectionSchema = z.discriminatedUnion("enabled", [
  z.strictObject({
    enabled: z.literal(true),
  }),
  z.strictObject({
    enabled: z.literal(false),
    password: UserSchema.shape.password,
  }),
]);
export default SpaceDeletionProtectionSchema;
