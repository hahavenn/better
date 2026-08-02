import type z from "zod";

import type UserCredentialsSchema from "../schemas/users/credentials.js";

export type UserCredentials = z.infer<typeof UserCredentialsSchema>;
