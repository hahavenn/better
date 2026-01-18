import type { User } from "~~/shared/types/user"

export type UserMeResponse = {
  id: User["id"],
  login: User["login"]
}