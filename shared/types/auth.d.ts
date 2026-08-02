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
  }

  // biome-ignore lint/style/useConsistentTypeDefinitions: due to nuxt-auth-utils
  interface UserSession {}

  // biome-ignore lint/style/useConsistentTypeDefinitions: due to nuxt-auth-utils
  interface SecureSessionData {}
}

export {};
