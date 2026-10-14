import { expect } from "@playwright/test";

import { test } from "~~/tests/playwright/fixtures/test.js";

test("opens the error report form from the responsive header controls", async ({
  page,
}) => {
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

  const panelId = await trigger.getAttribute("aria-controls");
  expect(panelId).not.toBeNull();

  const panel = page.locator(`#${panelId}`);
  await expect(panel).toBeVisible();
  if (!isDesktop) {
    await panel.locator('[data-action-log="errorReport.open"]').click();
  }
  await expect(panel.locator("form")).toBeVisible();
  await panel.locator("textarea").click();
  await expect(panel).toBeVisible();
  expect(
    await panel.evaluate(
      (element) => element.scrollWidth <= element.clientWidth,
    ),
  ).toBe(true);

  if (!isDesktop) {
    await trigger.click();
    await trigger.click();

    await expect(panel.locator("form")).not.toBeVisible();
    await expect(
      panel.locator('[data-action-log="errorReport.open"]'),
    ).toBeVisible();
  }
});
