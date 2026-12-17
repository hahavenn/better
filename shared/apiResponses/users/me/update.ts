import type { User } from "#auth-utils";

export type UsersMeUpdateResponse = {
  id: User["id"];
  username: User["username"];

  groups: User["groups"];
};
