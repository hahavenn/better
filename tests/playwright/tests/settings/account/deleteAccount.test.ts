import { expect } from "@playwright/test";

import { USERS_ENDPOINTS } from "~~/shared/constants/users.js";

import ApiHelper from "~~/tests/helpers/api/index.js";
import {
  openAccountDeletionDialog,
  waitForNuxtHydration,
} from "~~/tests/playwright/helpers/account.js";

import { test } from "~~/tests/playwright/fixtures/test.js";

const HOME_URL_REGEX = /\/en\/?$/;

test("rejects incorrect credentials and then permanently deletes the account", {
  tag: [
    "@settings",
    "@auth",
  ],
}, async ({ authenticated }) => {
  const { page, password, user } = authenticated;
  await page.goto("/en/settings/account");
  await waitForNuxtHydration(page);
  const credentialsDialog = await openAccountDeletionDialog(page);
  await credentialsDialog.getByLabel("Username").fill(user.username);
  const passwordInput = credentialsDialog.getByLabel("Current password");
  await passwordInput.fill(`${password}x`);
  await credentialsDialog
    .getByRole("button", {
      name: "Delete",
    })
    .click();
  await expect(
    credentialsDialog.getByText("The username or password is incorrect"),
  ).toBeVisible();
  await expect(passwordInput).toHaveValue(`${password}x`);
  await passwordInput.press("End");
  await passwordInput.press("Backspace");
  await expect(passwordInput).toHaveValue(password);
  await credentialsDialog
    .getByRole("button", {
      name: "Delete",
    })
    .click();
  await expect(page).toHaveURL(HOME_URL_REGEX);
  await expect(page.getByText("Account successfully deleted")).toBeVisible();
  const loginResponse = await ApiHelper.fetch(USERS_ENDPOINTS.AUTH.LOG_IN, {
    body: JSON.stringify({
      password,
      username: user.username,
    }),
    method: "POST",
  });
  expect(loginResponse.status).toBe(401);
});
