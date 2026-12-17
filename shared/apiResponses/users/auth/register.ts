import type { User } from "#auth-utils";

export type UsersAuthRegisterResponse = {
  id: User["id"];
  username: User["username"];

  groups: User["groups"];
};
