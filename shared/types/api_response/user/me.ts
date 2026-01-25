import type { User } from "#auth-utils";

export type UserMeResponse = {
  id: User["id"],
  login: User["login"]
}