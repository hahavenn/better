import z from "zod";

import UserGroupIdSchema from "./_id.js";

const UserGroupIdsSchema = z.array(UserGroupIdSchema);
export default UserGroupIdsSchema;
