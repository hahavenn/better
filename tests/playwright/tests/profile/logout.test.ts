import { expect } from "@playwright/test";

import { waitForNuxtHydration } from "~~/tests/playwright/helpers/settings.js";

import { test } from "~~/tests/playwright/fixtures/test.js";

const HOME_URL = /\/en\/?$/;
const AUTH_URL = /\/en\/auth\?/;

test("confirms dirty profile sign-out from the responsive application controls", {
  tag: [
    "@profile",
    "@auth",
  ],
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
    .getByRole("textbox", {
      name: "About me",
      exact: true,
    })
    .fill("Unsaved biography");
  async function signOut(accepted: boolean) {
    if ((page.viewportSize()?.width ?? 0) < 1280) {
      await page.locator('[data-action-log="app.menu.toggle"]').click();
    }
    await page
      .getByRole("button", {
        name: "Log out",
        exact: true,
      })
      .click();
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
  await signOut(false);
  await expect(
    page.getByRole("textbox", {
      name: "About me",
      exact: true,
    }),
  ).toHaveValue("Unsaved biography");
  await signOut(true);
  await expect(page).toHaveURL(HOME_URL);
  await page.goto("/en/profile");
  await expect(page).toHaveURL(AUTH_URL);
});
