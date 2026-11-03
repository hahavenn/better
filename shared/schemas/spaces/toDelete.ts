import z from "zod";

import UserSchema from "../users/_.js";

/**
 * Data accepted when deleting a space.
 *
 * @description An unprotected space needs no body. A protected space requires
 * the current password; that state-dependent rule is enforced atomically by
 * the deletion repository.
 */
const SpaceToDeleteSchema = z
  .strictObject({
    password: UserSchema.shape.password.optional(),
  })
  .default({});
export default SpaceToDeleteSchema;
