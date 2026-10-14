import { expect } from "@playwright/test";

import UsersHelper from "~~/tests/helpers/users/index.js";
import {
  changeUsername,
  installSessionCookie,
} from "~~/tests/playwright/helpers/account.js";

import { test } from "~~/tests/playwright/fixtures/test.js";

const ACCOUNT_SETTINGS_URL_REGEX = /\/en\/settings\/account\/?$/;
const AUTH_URL_REGEX = /\/en\/auth\/?$/;

test("invalidates another session after changing the username", async ({
  authenticated,
  browser,
}, testInfo) => {
  const { page, password, user } = authenticated;
  const baseURL = testInfo.project.use.baseURL;
  if (typeof baseURL !== "string") {
    throw new TypeError("Playwright baseURL must be configured");
  }

  const secondSession = await UsersHelper.logIn({
    password,
    username: user.username,
  });
  const secondContext = await browser.newContext({
    baseURL,
    locale: "en-US",
  });

  try {
    await installSessionCookie(secondContext, secondSession.Cookie, baseURL);
    const secondPage = await secondContext.newPage();
    await secondPage.goto("/en/settings/account");
    await expect(
      secondPage.getByRole("heading", {
        name: "Change username",
      }),
    ).toBeVisible();

    await page.goto("/en/settings/account");
    await changeUsername(page, password, `${user.username.slice(0, -5)}_next`);
    await expect(page).toHaveURL(ACCOUNT_SETTINGS_URL_REGEX);

    const passwordSection = secondPage
      .getByRole("heading", {
        name: "Change password",
      })
      .locator("xpath=ancestor::section[1]");
    await passwordSection
      .getByRole("textbox", {
        exact: true,
        name: "Current password",
      })
      .fill(password);
    await passwordSection
      .getByRole("textbox", {
        exact: true,
        name: "New password",
      })
      .fill(`${password}_invalidated`);
    await passwordSection
      .getByRole("textbox", {
        exact: true,
        name: "Repeat new password",
      })
      .fill(`${password}_invalidated`);
    await passwordSection
      .getByRole("button", {
        name: "Save",
      })
      .click();

    await expect(secondPage).toHaveURL(AUTH_URL_REGEX);
    await expect(
      secondPage.getByText("The session has ended. Log in again"),
    ).toBeVisible();
  } finally {
    await secondContext.close();
  }
});
