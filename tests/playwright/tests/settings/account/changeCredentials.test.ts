import { expect } from "@playwright/test";

import { waitForNuxtHydration } from "~~/tests/playwright/helpers/account.js";

import { test } from "~~/tests/playwright/fixtures/test.js";

const ACCOUNT_SETTINGS_URL_REGEX = /\/en\/settings\/account\/?$/;

test("changes username and password while preserving the current session", {
  tag: [
    "@settings",
    "@auth",
  ],
}, async ({ authenticated }) => {
  const { page, password, user } = authenticated;
  const newUsername = `${user.username.slice(0, -4)}.n@w`;
  const newPassword = `${password}_new`;
  await page.goto("/en/settings/account");
  await waitForNuxtHydration(page);
  await expect(
    page.getByRole("heading", {
      name: "Change username",
    }),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", {
      name: "Change password",
    }),
  ).toBeVisible();
  const usernameSection = page
    .getByRole("heading", {
      name: "Change username",
    })
    .locator("xpath=ancestor::section[1]");
  await usernameSection.getByLabel("New username").fill(newUsername);
  await usernameSection.getByLabel("Repeat username").fill(newUsername);
  await usernameSection
    .getByRole("button", {
      name: "Save",
    })
    .click();
  const dialog = page.getByRole("dialog", {
    name: "Confirm your password",
  });
  await expect(dialog).toBeVisible();
  await dialog.getByLabel("Current password").fill(password);
  await dialog
    .getByRole("button", {
      name: "Continue",
    })
    .click();
  await expect(page.getByText("Username changed")).toBeVisible();
  await expect(
    usernameSection.getByText(newUsername, {
      exact: true,
    }),
  ).toBeVisible();
  await expect(page).toHaveURL(ACCOUNT_SETTINGS_URL_REGEX);
  const passwordSection = page
    .getByRole("heading", {
      name: "Change password",
    })
    .locator("xpath=ancestor::section[1]");
  await expect(passwordSection.getByLabel("Username")).toHaveValue(newUsername);
  const currentPasswordInput = passwordSection.getByRole("textbox", {
    exact: true,
    name: "Current password",
  });
  await currentPasswordInput.fill(password);
  await passwordSection
    .getByRole("textbox", {
      exact: true,
      name: "New password",
    })
    .fill(newPassword);
  await passwordSection
    .getByRole("textbox", {
      exact: true,
      name: "Repeat new password",
    })
    .fill(newPassword);
  await passwordSection
    .getByRole("button", {
      name: "Save",
    })
    .click();
  await expect(page.getByText("Password changed")).toBeVisible();
  await expect(currentPasswordInput).toHaveValue("");
  await expect(page).toHaveURL(ACCOUNT_SETTINGS_URL_REGEX);
});
