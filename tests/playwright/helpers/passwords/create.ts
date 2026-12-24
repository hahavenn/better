import { expect, type Page } from "@playwright/test";

import { waitForNuxtHydration } from "~~/tests/playwright/helpers/settings.js";

/**
 * Create an unnamed master-protected space through the real browser worker.
 *
 * @param page - Authenticated page with tutorials dismissed
 * @param master - Synthetic password for this test only
 */
export default async function (page: Page, master: string) {
  await page.goto("/en");
  await waitForNuxtHydration(page);
  await page.locator('[data-action-log="space.create.open"]:visible').click();
  await page
    .getByRole("combobox", {
      name: "Type",
    })
    .click();
  await page
    .getByRole("option", {
      name: "Passwords",
    })
    .click();
  const dialog = page.getByRole("dialog", {
    name: "Create your space",
  });
  await dialog
    .getByRole("button", {
      name: "Create",
      exact: true,
    })
    .click();
  await expect(dialog.getByRole("alert")).toContainText(
    "nonempty master password",
  );
  await page
    .getByLabel("Master password", {
      exact: true,
    })
    .fill(master);
  await page
    .getByLabel("Repeat master password", {
      exact: true,
    })
    .fill(master);
  await page
    .getByRole("button", {
      name: "Create",
      exact: true,
    })
    .click();
  await page.locator('[data-action-log="passwords.lock.toggle"]').waitFor();
}
