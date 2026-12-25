import { expect } from "@playwright/test";

import { test } from "~~/tests/playwright/fixtures/test.js";

test("opens the error report form from the responsive header controls", {
  tag: "@error-reports",
}, async ({ page }) => {
  await page.addInitScript(() => {
    sessionStorage.setItem("better.actionLogger.enabled", "true");
  });
  await page.goto("/en");

  const isDesktop = (page.viewportSize()?.width ?? 0) >= 1280;
  const trigger = page.locator(
    isDesktop
      ? '[data-action-log="errorReport.open"]'
      : '[data-action-log="app.menu.toggle"]',
  );
  await trigger.click();
  if (!isDesktop) {
    await page
      .getByRole("button", {
        name: "Send feedback",
        exact: true,
      })
      .click();
    await expect(trigger).toHaveAttribute("aria-expanded", "false");
  }
  const panel = page.getByRole("dialog", {
    name: "Send feedback",
  });
  await expect(panel.locator("form")).toBeVisible();
  await panel.locator("textarea").click();
  await expect(panel).toBeVisible();
  expect(
    await panel.evaluate(
      (element) => element.scrollWidth <= element.clientWidth,
    ),
  ).toBe(true);

  if (page.viewportSize()?.width === 390) {
    expect((await panel.boundingBox())?.width).toBe(390);
  }
  await page.keyboard.press("Escape");
  await expect(panel).not.toBeVisible();
});
