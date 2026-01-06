import type z from "zod";
import { UserCredentialsZodSchema } from "~~/shared/zod/user";

const AuthService = {
  async login(data: z.infer<typeof UserCredentialsZodSchema>) {
    console.log("login", data);

    const userCredentialsParse = UserCredentialsZodSchema.safeParse(data);
    if(!userCredentialsParse.success) {
      return {
        ok: false,
        error: userCredentialsParse.error.issues[0]?.message ?? "Incorrect user credentials",
      } as const
    }

    return {
      ok: true
    } as const;
  }
};

export default AuthService;