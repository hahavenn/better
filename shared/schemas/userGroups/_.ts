import z from "zod";

import UserGroupIdSchema from "./_id.js";

const UserGroupSchema = z.strictObject({
  id: UserGroupIdSchema,

  name: z.string().trim().nonempty(),
});
export default UserGroupSchema;
