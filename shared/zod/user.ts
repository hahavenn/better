import z from "zod";

import { MAX_PASSWORD_LENGTH } from "../constants/user/password";
import { MAX_LOGIN_LENGTH } from "../constants/user/login";

/**
 * User credentials zod schema
 */
const UserCredentialsZodSchema = z.object(
  {
    login: z
      .string("Login should be string")
      .nonempty("Login can't be empty")
      .refine((login) => /^[\p{L}\d_-]+$/u.test(login), {
        error: "Login can contain only: letters, hieroglyphs, numbers, underscore and dash",
      })
      .refine((login) => login.length <= MAX_LOGIN_LENGTH, {
        error: `Max login length is ${MAX_LOGIN_LENGTH}`,
      }),
    password: z
      .string("Password should be string")
      .nonempty("Password can't be empty")
      .refine((password) => password.length <= MAX_PASSWORD_LENGTH, {
        error: `Max password length is ${MAX_PASSWORD_LENGTH}`,
      }),
  },
  { error: "Invalid input. Expected { login, password }" }
);

/**
 * User id zod definition
 */
const UserIdZod = z.uuid({
  version: "v4",
  error: "User id should be in uuid v4 format",
});

export { UserCredentialsZodSchema, UserIdZod };
