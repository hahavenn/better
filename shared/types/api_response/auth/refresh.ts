import type { User } from "~~/shared/types/user";

export type AuthRefreshResponse = {
  id: User["id"];
};
