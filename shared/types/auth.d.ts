import type { UserGroupIds } from "./userGroups.js";

declare module "#auth-utils" {
  // biome-ignore lint/style/useConsistentTypeDefinitions: due to nuxt-auth-utils
  interface User {
    /**
     * User identifier in uuid v4 format
     */
    id: string;

    /**
     * Username
     */
    username: string;

    /**
     * Current group UUIDs; empty when the account has no memberships.
     */
    groups: UserGroupIds;
  }

  // biome-ignore lint/style/useConsistentTypeDefinitions: due to nuxt-auth-utils
  interface UserSession {
    /**
     * One-response signal that the server rejected and cleared this session
     */
    ended?: true;
  }

  // biome-ignore lint/style/useConsistentTypeDefinitions: due to nuxt-auth-utils
  interface SecureSessionData {
    /**
     * Version used to invalidate previously issued sessions
     */
    sessionVersion: number;
  }
}
