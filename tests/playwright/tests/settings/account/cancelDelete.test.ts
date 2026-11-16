import { expect } from "@playwright/test";

import UsersHelper from "~~/tests/helpers/users/index.js";
import {
  openAccountDeletionDialog,
  waitForNuxtHydration,
} from "~~/tests/playwright/helpers/account.js";

import { test } from "~~/tests/playwright/fixtures/test.js";

const ACCOUNT_SETTINGS_URL_REGEX = /\/en\/settings\/account\/?$/;

test("cancels either account-deletion confirmation without deleting", {
  tag: "@settings",
}, async ({ authenticated }) => {
  const { page, password, user } = authenticated;
  await page.goto("/en/settings/account");
  await waitForNuxtHydration(page);
  const deletionSection = page
    .getByRole("heading", {
      name: "Delete account",
    })
    .locator("xpath=ancestor::section[1]");
  await deletionSection
    .getByRole("button", {
      name: "Delete account",
    })
    .click();
  const warningDialog = page.getByRole("alertdialog", {
    name: "Delete account?",
  });
  await warningDialog
    .getByRole("button", {
      name: "Cancel",
    })
    .click();
  await expect(warningDialog).toBeHidden();
  const credentialsDialog = await openAccountDeletionDialog(page);
  await credentialsDialog
    .getByRole("button", {
      name: "Cancel",
    })
    .click();
  await expect(credentialsDialog).toBeHidden();
  await expect(page).toHaveURL(ACCOUNT_SETTINGS_URL_REGEX);
  await expect(
    UsersHelper.logIn({
      password,
      username: user.username,
    }),
  ).resolves.toBeDefined();
});
