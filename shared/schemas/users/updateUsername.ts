import z from "zod";

import UserSchema from "./_.js";

const UserUpdateUsernameSchema = z.strictObject({
  password: UserSchema.shape.password,
  username: UserSchema.shape.username,
});
export default UserUpdateUsernameSchema;
