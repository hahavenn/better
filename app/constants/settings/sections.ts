import type { SettingsSection } from "~/types/settings/section";

import PATHS from "~/constants/app/paths";

const SETTINGS_SECTIONS = [
  {
    icon: "manage_accounts",
    id: "account",
    path: PATHS.SETTINGS.ACCOUNT,
    titleKey: "settings.sections.account",
  },
  {
    icon: "settings_applications",
    id: "application",
    path: PATHS.SETTINGS.APPLICATION,
    titleKey: "settings.sections.application",
  },
  {
    icon: "notifications_settings",
    id: "notifications",
    path: PATHS.SETTINGS.NOTIFICATIONS,
    titleKey: "settings.sections.notifications",
  },
] as const satisfies readonly SettingsSection[];

export default SETTINGS_SECTIONS;
