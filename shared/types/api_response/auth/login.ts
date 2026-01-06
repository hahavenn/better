import type { User } from "~~/shared/types/user";

export type AuthLoginResponse = {
  userId: User["id"];
  login: User["login"];
};
