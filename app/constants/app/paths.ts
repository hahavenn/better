/**
 * All paths used in project (client-only)
 */
const PATHS = {
  HOME: "/",

  ADMIN: "/admin",
  ADMIN_LOGS: "/admin/logs",
  ADMIN_PROJECT: "/admin/project",
  ADMIN_REPORTS: "/admin/reports",
  ADMIN_STORAGE: "/admin/storage",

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
