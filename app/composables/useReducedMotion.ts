import { computed, useMediaQuery } from "#imports";

import useUserSettingsStore from "~/stores/userSettings/index.js";

/**
 * Resolve whether visual motion must be reduced
 *
 * @description Combines the authenticated user's explicit preference with
 * the operating-system accessibility preference. Programmatic animations use
 * this composable; CSS animations are covered by global styles.
 *
 * @return Reactive effective reduced-motion preference
 */
export default function () {
  const userSettingsStore = useUserSettingsStore();
  const systemPrefersReducedMotion = useMediaQuery(
    "(prefers-reduced-motion: reduce)",
  );

  return computed(
    () =>
      userSettingsStore.settings.animationsDisabled ||
      systemPrefersReducedMotion.value,
  );
}
