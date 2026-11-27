import type { Page } from "@playwright/test";
import { expect } from "@playwright/test";

/**
 * Capture a stable visual checkpoint.
 *
 * @param page - Playwright page to capture
 * @param name - Snapshot file name
 * @param options - Screenshot area; fullPage defaults to true
 */
export default async function (
  page: Page,
  name: string,
  options: {
    fullPage?: boolean;
  } = {},
) {
  await page.addStyleTag({
    content: `
      *, *::before, *::after {
        animation-delay: 0s !important;
        animation-duration: 0s !important;
        caret-color: transparent !important;
        scroll-behavior: auto !important;
        transition-delay: 0s !important;
        transition-duration: 0s !important;
      }
    `,
  });
  await page.evaluate(async () => document.fonts.ready);
  await expect(page.locator("[aria-busy='true']")).toHaveCount(0);
  await expect.soft(page).toHaveScreenshot(name, {
    fullPage: options.fullPage ?? true,
  });
}
