import { expect } from "@playwright/test";

import { test } from "../fixtures/test.js";

test("keeps the error report form inside the dropdown panel", async ({
  page,
}) => {
  await page.addInitScript(() => {
    sessionStorage.setItem("better.actionLogger.enabled", "true");
  });
  await page.goto("/en");

  const trigger = page.locator('[data-action-log="errorReport.open"]');
  await trigger.click();

  const panelId = await trigger.getAttribute("aria-controls");
  expect(panelId).not.toBeNull();

  const panel = page.locator(`#${panelId}`);
  await expect(panel).toBeVisible();
  expect(
    await panel.evaluate(
      (element) => element.scrollWidth <= element.clientWidth,
    ),
  ).toBe(true);
});
