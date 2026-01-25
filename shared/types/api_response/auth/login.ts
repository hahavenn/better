import type { User } from "#auth-utils";

export type AuthLoginResponse = {
  id: User["id"];
  login: User["login"];
};
