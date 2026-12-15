import type { Locator, Page } from "@playwright/test";

export const ACCOUNT_URL_REGEX = /\/en\/settings\/account\/?$/;
export const DESKTOP_BREAKPOINT = 1280;

/**
 * Wait until Nuxt has hydrated the server-rendered page.
 *
 * @param page - Current browser page
 */
export async function waitForNuxtHydration(page: Page) {
  await page.waitForFunction(() => {
    const nuxtRoot = document.querySelector("#__better");
    return nuxtRoot !== null && "__vue_app__" in nuxtRoot;
  });
}

/**
 * Open a settings popup after its trigger has finished scrolling into view.
 *
 * @description
 * Dropdowns close on page scroll. Deliver the scroll event before clicking a
 * below-the-fold trigger so automation follows the user's scroll-then-click.
 *
 * @param trigger - Accessible popup trigger
 */
export async function openSettingsDropdown(trigger: Locator) {
  await trigger.scrollIntoViewIfNeeded();
  await trigger.evaluate(
    () =>
      new Promise<void>((resolve) => requestAnimationFrame(() => resolve())),
  );
  await trigger.click();
}
