import { expect } from "@playwright/test";

import { waitForNuxtHydration } from "~~/tests/playwright/helpers/settings.js";

import { test } from "~~/tests/playwright/fixtures/test.js";

const PROFILE_URL = /\/en\/profile\/?$/;
const SETTINGS_URL = /\/en\/settings/;

test("preserves a dirty draft on Stay and discards it only after confirmed departure", {
  tag: "@profile",
}, async ({ authenticated }) => {
  const { page } = authenticated;
  await page.goto("/en/profile");
  await waitForNuxtHydration(page);
  await page
    .getByRole("button", {
      name: "Edit",
      exact: true,
    })
    .click();
  await page
    .getByLabel("Full name", {
      exact: true,
    })
    .fill("Unsaved name");
  async function chooseDeparture(accepted: boolean) {
    if ((page.viewportSize()?.width ?? 0) < 1280) {
      await page.locator('[data-action-log="app.menu.toggle"]').click();
    }
    await page.locator('[data-action-log="settings.open"]:visible').click();
    const dialog = page.getByRole("alertdialog", {
      name: "Unsaved changes",
    });
    await expect(dialog).toBeVisible();
    await dialog
      .getByRole("button", {
        name: accepted ? "Leave without saving" : "Stay",
        exact: true,
      })
      .click();
  }
  await chooseDeparture(false);
  await expect(page).toHaveURL(PROFILE_URL);
  await expect(
    page.getByLabel("Full name", {
      exact: true,
    }),
  ).toHaveValue("Unsaved name");
  await chooseDeparture(true);
  await expect(page).toHaveURL(SETTINGS_URL);
  await page.goto("/en/profile");
  await waitForNuxtHydration(page);
  await expect(
    page.getByText("Unsaved name", {
      exact: true,
    }),
  ).toHaveCount(0);
  await expect(
    page.getByRole("button", {
      name: "Edit",
      exact: true,
    }),
  ).toBeVisible();
});
