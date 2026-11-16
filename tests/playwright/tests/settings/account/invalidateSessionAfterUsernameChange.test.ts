import { expect } from "@playwright/test";

import UsersHelper from "~~/tests/helpers/users/index.js";
import {
  changeUsername,
  installSessionCookie,
} from "~~/tests/playwright/helpers/account.js";

import { test } from "~~/tests/playwright/fixtures/test.js";

const ACCOUNT_SETTINGS_URL_REGEX = /\/en\/settings\/account\/?$/;

test(
  "invalidates another session after changing the username",
  {
    tag: [
      "@settings",
      "@auth",
    ],
  },
  async ({ authenticated, browser }, testInfo) => {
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
      const nextUsername = `${user.username.slice(0, -5)}_next`;
      await changeUsername(page, password, nextUsername);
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

      await expect(secondPage).toHaveURL(
        (url) =>
          url.pathname === "/en/auth" &&
          url.searchParams.get("backUrl") === "/en/settings/account",
      );
      await expect(
        secondPage.getByText("The session has ended. Log in again"),
      ).toBeVisible();

      const logInForm = secondPage.getByRole("form", {
        name: "Log in",
      });
      await logInForm.getByLabel("Username").fill(nextUsername);
      await logInForm
        .getByLabel("Password", {
          exact: true,
        })
        .fill(password);
      await logInForm
        .getByRole("button", {
          name: "Log in",
        })
        .click();

      await expect(secondPage).toHaveURL(ACCOUNT_SETTINGS_URL_REGEX);
    } finally {
      await secondContext.close();
    }
  },
);
