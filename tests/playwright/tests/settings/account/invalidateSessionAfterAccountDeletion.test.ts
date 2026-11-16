import { expect } from "@playwright/test";

import UsersHelper from "~~/tests/helpers/users/index.js";
import {
  installSessionCookie,
  openAccountDeletionDialog,
  waitForNuxtHydration,
} from "~~/tests/playwright/helpers/account.js";

import { test } from "~~/tests/playwright/fixtures/test.js";

const HOME_URL_REGEX = /\/en\/?$/;

test(
  "ends another active session after deleting the account",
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
          name: "Delete account",
        }),
      ).toBeVisible();
      await page.goto("/en/settings/account");
      await waitForNuxtHydration(page);
      const credentialsDialog = await openAccountDeletionDialog(page);
      await credentialsDialog.getByLabel("Username").fill(user.username);
      await credentialsDialog.getByLabel("Current password").fill(password);
      await credentialsDialog
        .getByRole("button", {
          name: "Delete",
        })
        .click();
      await expect(page).toHaveURL(HOME_URL_REGEX);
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
