import type { User } from "~~/shared/types/user";

export type AuthRegisterResponse = {
  id: User["id"];
  login: User["login"];
};
