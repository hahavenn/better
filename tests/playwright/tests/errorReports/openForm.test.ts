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
  const panelId = await trigger.getAttribute("aria-controls");
  expect(panelId).not.toBeNull();

  const panel = page.locator(`#${panelId}`);
  await trigger.click();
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

test("preserves an attachment draft after a failed report and sends it on retry", {
  tag: [
    "@error-reports",
    "@files",
  ],
}, async ({ page }) => {
  await page.addInitScript(() => {
    sessionStorage.setItem("better.actionLogger.enabled", "true");
  });
  let attempts = 0;
  await page.route("**/api/error-reports", async (route) => {
    attempts++;
    if (attempts === 1) {
      await route.fulfill({
        status: 500,
        contentType: "application/json",
        body: JSON.stringify({
          message: "Test upload failure",
        }),
      });
    } else {
      await route.continue();
    }
  });
  await page.goto("/en");
  const desktop = (page.viewportSize()?.width ?? 0) >= 1280;
  const trigger = desktop
    ? page.getByRole("button", {
        name: "Report/suggest",
        exact: true,
      })
    : page.getByRole("button", {
        name: "Site actions",
        exact: true,
      });
  await trigger.click();
  if (!desktop) {
    await page
      .getByRole("button", {
        name: "Report/suggest",
        exact: true,
      })
      .click();
  }
  const description = page.getByRole("textbox", {
    name: "Problem description",
    exact: true,
  });
  await description.fill("Report with original evidence");
  await page.locator('input[type="file"]').setInputFiles({
    name: "diagnostics.txt",
    mimeType: "text/plain",
    buffer: Buffer.from("Original diagnostic evidence"),
  });
  const files = page.getByRole("list", {
    name: "Selected files",
  });
  await expect(files).toContainText("diagnostics.txt");
  const send = page.getByRole("button", {
    name: "Send",
    exact: true,
  });
  const failed = page.waitForResponse(
    (response) =>
      response.url().endsWith("/api/error-reports") &&
      response.status() === 500,
  );
  await send.click();
  await failed;
  await expect(send).toBeEnabled();
  await expect(description).toHaveValue("Report with original evidence");
  await expect(files).toContainText("diagnostics.txt");
  await trigger.click();
  await trigger.click();
  if (!desktop) {
    await page
      .getByRole("button", {
        name: "Report/suggest",
        exact: true,
      })
      .click();
  }
  await expect(description).toHaveValue("Report with original evidence");
  await expect(files).toContainText("diagnostics.txt");
  const accepted = page.waitForResponse(
    (response) =>
      response.url().endsWith("/api/error-reports") &&
      response.status() === 201,
  );
  await send.click();
  const acceptedResponse = await accepted;
  expect(await acceptedResponse.json()).toEqual({
    id: expect.any(String),
  });
  await expect(description).not.toBeVisible();
  await trigger.click();
  if (!desktop) {
    await page
      .getByRole("button", {
        name: "Report/suggest",
        exact: true,
      })
      .click();
  }
  await expect(description).toHaveValue("");
  await expect(files).toHaveCount(0);
  expect(attempts).toBe(2);
});
