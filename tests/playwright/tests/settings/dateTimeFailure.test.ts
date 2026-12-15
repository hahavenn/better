import { expect } from "@playwright/test";

import UserSettingsHelper from "~~/tests/helpers/userSettings/index.js";
import { waitForNuxtHydration } from "~~/tests/playwright/helpers/settings.js";

import { test } from "~~/tests/playwright/fixtures/test.js";

test("rolls a rejected date preference back and allows a later successful retry", {
  tag: "@settings",
}, async ({ authenticated }) => {
  const { page, Cookie } = authenticated;
  await UserSettingsHelper.update(Cookie, {
    animationsDisabled: true,
  });
  await page.goto("/en/settings/application");
  await waitForNuxtHydration(page);
  const format = page.getByRole("combobox", {
    name: "Date format",
    exact: true,
  });
  let finish: (() => void) | undefined;
  const gate = new Promise<void>((resolve) => {
    finish = resolve;
  });
  let requests = 0;
  await page.route("**/api/users/me/settings", async (route) => {
    if (route.request().method() !== "PATCH") {
      return route.continue();
    }
    requests += 1;
    await gate;
    await route.fulfill({
      status: 500,
      contentType: "application/json",
      body: JSON.stringify({
        statusCode: 500,
        message: "Save failed",
      }),
    });
  });
  await format.click();
  await page
    .getByRole("option", {
      name: "2006-11-22",
      exact: true,
    })
    .click();
  try {
    await expect(
      format
        .getByText("2006-11-22", {
          exact: true,
        })
        .filter({
          visible: true,
        }),
    ).toBeVisible();
    await expect(format).toHaveAttribute("aria-disabled", "true");
    await format.evaluate((element) =>
      element.dispatchEvent(
        new MouseEvent("click", {
          bubbles: true,
        }),
      ),
    );
    await expect.poll(() => requests).toBe(1);
  } finally {
    finish?.();
  }
  await expect(
    format
      .getByText("Follow interface language", {
        exact: true,
      })
      .filter({
        visible: true,
      }),
  ).toBeVisible();
  await expect(format).not.toHaveAttribute("aria-disabled", "true");
  expect(
    (await (await page.request.get("/api/users/me/settings")).json())
      .dateFormat,
  ).toBe("locale");
  await page.unroute("**/api/users/me/settings");
  await format.click();
  await page
    .getByRole("option", {
      name: "2006-11-22",
      exact: true,
    })
    .click();
  await expect(format).not.toHaveAttribute("aria-disabled", "true");
  await page.reload();
  await expect(
    format
      .getByText("2006-11-22", {
        exact: true,
      })
      .filter({
        visible: true,
      }),
  ).toBeVisible();
});
