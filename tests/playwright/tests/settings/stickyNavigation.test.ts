import { expect } from "@playwright/test";

import { DESKTOP_BREAKPOINT } from "~~/tests/playwright/helpers/settings.js";

import { test } from "~~/tests/playwright/fixtures/test.js";

test("keeps the responsive settings navigation sticky while scrolling", {
  tag: "@settings",
}, async ({ authenticated }) => {
  const { page } = authenticated;
  await page.goto("/en/settings/account");
  const navigation =
    (page.viewportSize()?.width ?? 0) >= DESKTOP_BREAKPOINT
      ? page.locator(".desktop_navigation")
      : page.locator(".mobile_navigation");
  await expect(navigation).toBeVisible();
  const topBeforeScroll = await navigation.evaluate(
    (element) => element.getBoundingClientRect().top,
  );
  await page.addStyleTag({
    content:
      ".section_content::after { content: ''; display: block; height: 150vh; }",
  });
  await page.evaluate(() => window.scrollTo(0, 600));
  await expect
    .poll(() =>
      navigation.evaluate((element) => element.getBoundingClientRect().top),
    )
    .toBeCloseTo(topBeforeScroll, 0);
});
