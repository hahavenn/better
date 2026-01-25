import type { User } from "#auth-utils";

export type AuthRefreshResponse = {
  id: User["id"];
};
