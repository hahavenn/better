import type { User } from "#auth-utils";

export type UsersAuthLogInResponse = {
  id: User["id"];
  username: User["username"];

  groups: User["groups"];
};
