import z from "zod";

import UserSchema from "./_.js";

const UserUpdatePasswordSchema = z.strictObject({
  currentPassword: UserSchema.shape.password,
  password: UserSchema.shape.password,
});
export default UserUpdatePasswordSchema;
