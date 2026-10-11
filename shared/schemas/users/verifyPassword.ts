import z from "zod";

import UserSchema from "./_.js";

const UserVerifyPasswordSchema = z.strictObject({
  password: UserSchema.shape.password,
});
export default UserVerifyPasswordSchema;
