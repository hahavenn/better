import { expect } from "@playwright/test";

import UsersHelper from "~~/tests/helpers/users/index.js";
import {
  installSessionCookie,
  waitForNuxtHydration,
} from "~~/tests/playwright/helpers/account.js";

import { test } from "~~/tests/playwright/fixtures/test.js";

test(
  "invalidates another session after changing the password",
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
          name: "Change password",
        }),
      ).toBeVisible();

      await page.goto("/en/settings/account");
      await waitForNuxtHydration(page);
      const passwordSection = page
        .getByRole("heading", {
          name: "Change password",
        })
        .locator("xpath=ancestor::section[1]");
      await passwordSection
        .getByLabel("Current password", {
          exact: true,
        })
        .fill(password);
      await passwordSection
        .getByLabel("New password", {
          exact: true,
        })
        .fill(`${password}_next`);
      await passwordSection
        .getByLabel("Repeat new password")
        .fill(`${password}_next`);
      await passwordSection
        .getByRole("button", {
          name: "Save",
        })
        .click();
      await expect(page.getByText("Password changed")).toBeVisible();

      await secondPage.reload();
      await expect(secondPage).toHaveURL(
        (url) =>
          url.pathname === "/en/auth" &&
          url.searchParams.get("backUrl") === "/en/settings/account",
      );
      await expect(
        secondPage.getByText("The session has ended. Log in again"),
      ).toBeVisible();
    } finally {
      await secondContext.close();
    }
  },
);
