import type { User } from "~~/shared/types/user";

export type AuthLoginResponse = {
  id: User["id"];
  login: User["login"];
};
