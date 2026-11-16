import z from "zod";

import {
  MAX_PASSWORD_LENGTH,
  MAX_USERNAME_LENGTH,
} from "~~/shared/constants/users";

import UserIdSchema from "./_id";

// Empty input is handled by `.nonempty()` so it produces only the required
// error; this expression validates the character set for non-empty values.
const USERNAME_REGEX = /^(?:[\p{L}\d_@.-]+)?$/u;

const UserSchema = z.strictObject({
  id: UserIdSchema,

  username: z
    .string("Username must be string")
    .nonempty("Username can't be empty")
    .regex(
      USERNAME_REGEX,
      "Username can contain only: letters, hieroglyphs, numbers, underscore, dash, @ and dot",
    )
    .max(MAX_USERNAME_LENGTH, `Max username length is ${MAX_USERNAME_LENGTH}`),

  password: z
    .string("Password must be string")
    .nonempty("Password can't be empty")
    .max(MAX_PASSWORD_LENGTH, `Max password length is ${MAX_PASSWORD_LENGTH}`),

  sessionVersion: z.int().positive("Session version must be positive integer"),

  createdAt: z.iso.datetime({
    precision: 3,
    error: "User's createdAt property must be ISO date string",
  }),
  updatedAt: z.iso.datetime({
    precision: 3,
    error: "User's updatedAt property must be ISO date string",
  }),
});
export default UserSchema;
