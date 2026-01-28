import type { User } from "#auth-utils";

export type AuthRegisterResponse = {
  id: User["id"];
  login: User["login"];
};
