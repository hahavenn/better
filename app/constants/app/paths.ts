/**
 * All paths used in project (client-only)
 */
const PATHS = {
  HOME: "/",

  ADMIN: "/admin",

  CREATE: "/create",

  AUTH: "/auth",

  PROFILE: "/profile",

  SETTINGS: {
    ACCOUNT: "/settings/account",
    APPLICATION: "/settings/application",
    NOTIFICATIONS: "/settings/notifications",
    ROOT: "/settings",
  },
} as const;
export default PATHS;
