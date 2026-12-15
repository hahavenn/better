import { expect } from "@playwright/test";

import UserSettingsHelper from "~~/tests/helpers/userSettings/index.js";
import {
  openSettingsDropdown,
  waitForNuxtHydration,
} from "~~/tests/playwright/helpers/settings.js";

import { test } from "~~/tests/playwright/fixtures/test.js";

test("closes before saving and keeps rollback closed until the user retries", {
  tag: "@settings",
}, async ({ authenticated }) => {
  const { Cookie, page } = authenticated;
  await UserSettingsHelper.update(Cookie, {
    themePalette: "blue",
    animationsDisabled: true,
  });
  await page.goto("/en/settings/application");
  await waitForNuxtHydration(page);
  const trigger = page.getByRole("button", {
    name: "Choose theme color: Blue",
    exact: true,
  });
  await openSettingsDropdown(trigger);
  const picker = page.getByRole("dialog", {
    name: "Theme color",
    exact: true,
  });
  let release: (() => void) | undefined;
  const gate = new Promise<void>((resolve) => {
    release = resolve;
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
        message: "Palette save failed",
      }),
    });
  });
  await picker
    .getByRole("button", {
      name: "Forest",
      exact: true,
    })
    .click();
  try {
    await expect(picker).toBeHidden();
    const pendingTrigger = page.getByRole("button", {
      name: "Choose theme color: Forest",
      exact: true,
    });
    await expect(pendingTrigger).toHaveAttribute("aria-expanded", "false");
    await expect(pendingTrigger).toBeDisabled();
    await pendingTrigger.evaluate((element: HTMLButtonElement) =>
      element.click(),
    );
    await expect.poll(() => requests).toBe(1);
    await expect(picker).toBeHidden();
  } finally {
    release?.();
  }
  await expect(trigger).toBeFocused();
  await expect(picker).toBeHidden();
  expect(
    (await (await page.request.get("/api/users/me/settings")).json())
      .themePalette,
  ).toBe("blue");
  await page.unroute("**/api/users/me/settings");
  await openSettingsDropdown(trigger);
  await expect(
    picker.getByRole("button", {
      name: "Blue",
      exact: true,
    }),
  ).toBeFocused();
  await picker
    .getByRole("button", {
      name: "Forest",
      exact: true,
    })
    .click();
  await expect(
    page.getByRole("button", {
      name: "Choose theme color: Forest",
      exact: true,
    }),
  ).toBeFocused();
  await expect(picker).toBeHidden();
  expect(
    (await (await page.request.get("/api/users/me/settings")).json())
      .themePalette,
  ).toBe("forest");
});
