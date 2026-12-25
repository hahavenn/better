/**
 * Protected URLs used by the administrator pages and native download links.
 */
export const ADMIN_ENDPOINTS = {
  logs: "/api/admin/logs",
  entries: "/api/admin/log-entries",
  download: "/api/admin/log-download",
  reports: "/api/admin/reports",
  reportSettings: "/api/admin/reports/settings",
  report: "/api/admin/reports/detail",
  attachment: "/api/admin/reports/attachment",
  project: "/api/admin/project",
} as const;

/**
 * Number of matching records returned before probing for another page.
 */
export const ADMIN_PAGE_SIZE = 20;

/**
 * Private log directories shared by writers and the administrator filters.
 */
export const LOG_CATEGORIES = [
  "general",
  "database",
  "dev",
] as const;

/**
 * Accept a UTC day with an optional positive rotation number.
 */
export const LOG_NAME_PATTERN = /^\d{4}-\d{2}-\d{2}(?:\.[1-9]\d{0,8})?\.log$/;
