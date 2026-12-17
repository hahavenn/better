import z from "zod";

import UserSchema from "~~/shared/schemas/users/_.js";
import UserIdSchema from "~~/shared/schemas/users/_id.js";

const DevAssignAdminSchema = z.union([
  z.strictObject({
    userId: UserIdSchema,
  }),
  z.strictObject({
    username: UserSchema.shape.username,
  }),
]);
export default DevAssignAdminSchema;
