import type z from "zod";

import type UserCredentialsSchema from "../schemas/users/credentials.js";

export type UserCredentials = z.infer<typeof UserCredentialsSchema>;

export type UserCredentialsValidationIssue = {
  code: "invalid_format" | "invalid_type" | "too_big" | "too_small" | "unknown";
  field: keyof UserCredentials | null;
  message: string;
};

export type UserCredentialsValidationResult =
  | {
      data: UserCredentials;
      error?: never;
    }
  | {
      data?: never;
      error: {
        issues: UserCredentialsValidationIssue[];
        message: string;
      };
    };
