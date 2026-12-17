import z from "zod";

import {
  AVATAR_MAX_BYTES,
  AVATAR_MAX_SIDE,
} from "~~/shared/constants/avatars.js";

import FileIdSchema from "~~/shared/schemas/files/_id.js";

const UserAvatarSchema = z
  .strictObject({
    id: FileIdSchema,

    height: z.int().min(1).max(AVATAR_MAX_SIDE),
    size: z.int().positive().max(AVATAR_MAX_BYTES),
    width: z.int().min(1).max(AVATAR_MAX_SIDE),
  })
  .refine((value) => value.width === value.height, "Avatar must be square");
export default UserAvatarSchema;
