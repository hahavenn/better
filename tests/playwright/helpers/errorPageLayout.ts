import type { Page } from "@playwright/test";
import { expect } from "@playwright/test";

/**
 * Verify that the error shell fits the viewport without duplicate landmarks.
 *
 * @param page - Rendered error page at a normal test viewport
 * @return Completion after layout and fonts have settled
 */
export default async function (page: Page) {
  await page.evaluate(async () => document.fonts.ready);
  await expect(page.getByRole("banner")).toHaveCount(1);
  await expect(page.getByRole("main")).toHaveCount(1);
  await expect
    .poll(() =>
      page.evaluate(() => ({
        horizontal:
          document.documentElement.scrollWidth -
          document.documentElement.clientWidth,
        vertical:
          document.documentElement.scrollHeight -
          document.documentElement.clientHeight,
      })),
    )
    .toEqual({
      horizontal: 0,
      vertical: 0,
    });
}
