import z from "zod";

import UserProfileSchema from "./profile.js";

const UserProfileUpdateSchema = UserProfileSchema.omit({
  avatar: true,
}).extend({
  avatarAction: z
    .enum([
      "keep",
      "remove",
      "replace",
    ])
    .default("keep"),
});
export default UserProfileUpdateSchema;
