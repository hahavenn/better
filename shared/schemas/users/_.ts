import z from "zod";

import {
  MAX_PASSWORD_LENGTH,
  MAX_USERNAME_LENGTH,
} from "~~/shared/constants/users";

import UserIdSchema from "./_id";

const USERNAME_REGEX = /^[\p{L}\d_-]+$/u;

const UserSchema = z.strictObject({
  createdAt: z.iso.datetime(
    "User's createdAt property must be ISO date string",
  ),

  id: UserIdSchema,

  password: z
    .string("Password must be string")
    .nonempty("Password can't be empty")
    .refine((p) => p.length <= MAX_PASSWORD_LENGTH, {
      error: `Max password length is ${MAX_PASSWORD_LENGTH}`,
    }),

  updatedAt: z.iso.datetime(
    "User's updatedAt property must be ISO date string",
  ),

  username: z
    .string("Username must be string")
    .nonempty("Username can't be empty")
    .refine((l) => USERNAME_REGEX.test(l), {
      error:
        "Username can contain only: letters, hieroglyphs, numbers, underscore and dash",
    })
    .refine((l) => l.length <= MAX_USERNAME_LENGTH, {
      error: `Max username length is ${MAX_USERNAME_LENGTH}`,
    }),
});
export default UserSchema;
