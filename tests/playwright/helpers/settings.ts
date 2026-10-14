import type { Page } from "@playwright/test";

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
