import type { User } from "~~/shared/types/user";

export type AuthRegisterResponse = {
  userId: User["id"];
  login: User["login"];
};
