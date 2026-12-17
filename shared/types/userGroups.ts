import type z from "zod";

import type UserGroupSchema from "../schemas/userGroups/_.js";
import type UserGroupIdSchema from "../schemas/userGroups/_id.js";
import type UserGroupIdsSchema from "../schemas/userGroups/ids.js";

export type UserGroup = z.output<typeof UserGroupSchema>;
export type UserGroupId = z.output<typeof UserGroupIdSchema>;
export type UserGroupIds = z.output<typeof UserGroupIdsSchema>;
