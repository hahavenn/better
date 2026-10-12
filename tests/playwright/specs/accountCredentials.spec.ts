import type { BrowserContext, Page } from "@playwright/test";
import { expect } from "@playwright/test";

import { USERS_ENDPOINTS } from "~~/shared/constants/users.js";

import ApiHelper from "~~/tests/helpers/api/index.js";
import UsersHelper from "~~/tests/helpers/users/index.js";

import { test } from "../fixtures/test.js";

const ACCOUNT_SETTINGS_URL_REGEX = /\/en\/settings\/account\/?$/;
const AUTH_URL_REGEX = /\/en\/auth\/?$/;
const HOME_URL_REGEX = /\/en\/?$/;

/**
 * Wait until Nuxt has hydrated the server-rendered page.
 *
 * @param page - Current browser page
 */
async function waitForNuxtHydration(page: Page) {
  await page.waitForFunction(() => {
    const nuxtRoot = document.querySelector("#__better");
    return nuxtRoot !== null && "__vue_app__" in nuxtRoot;
  });
}

/**
 * Install a session returned by an API helper into a browser context.
 *
 * @param context - Target isolated browser context
 * @param cookie - Set-Cookie value returned by the authentication endpoint
 * @param baseURL - Playwright application URL
 */
async function installSessionCookie(
  context: BrowserContext,
  cookie: string,
  baseURL: string,
) {
  const [cookiePair] = cookie.split(";", 1);
  const separatorIndex = cookiePair?.indexOf("=") ?? -1;
  if (!(cookiePair && separatorIndex > 0)) {
    throw new Error("Authentication response did not contain a session cookie");
  }

  await context.addCookies([
    {
      name: cookiePair.slice(0, separatorIndex),
      url: baseURL,
      value: cookiePair.slice(separatorIndex + 1),
    },
  ]);
}

/**
 * Change the username through the settings form.
 *
 * @param page - Authenticated settings page
 * @param password - Current account password
 * @param username - New username
 */
async function changeUsername(page: Page, password: string, username: string) {
  await waitForNuxtHydration(page);

  const usernameSection = page
    .getByRole("heading", {
      name: "Change username",
    })
    .locator("xpath=ancestor::section[1]");
  await usernameSection.getByLabel("New username").fill(username);
  await usernameSection.getByLabel("Repeat username").fill(username);
  await usernameSection
    .getByRole("button", {
      name: "Save",
    })
    .click();

  const dialog = page.getByRole("dialog", {
    name: "Confirm your password",
  });
  await dialog.getByLabel("Current password").fill(password);
  await dialog
    .getByRole("button", {
      name: "Continue",
    })
    .click();
  await expect(page.getByText("Username changed")).toBeVisible();
}

/**
 * Open both account-deletion confirmation steps
 *
 * @param page - Authenticated account settings page
 * @return Credentials confirmation dialog
 */
async function openAccountDeletionDialog(page: Page) {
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
  await expect(warningDialog).toBeVisible();
  await warningDialog
    .getByRole("button", {
      name: "Delete",
    })
    .click();

  const credentialsDialog = page.getByRole("dialog", {
    name: "Confirm your credentials",
  });
  await expect(credentialsDialog).toBeVisible();
  return credentialsDialog;
}

test("changes username and password while preserving the current session", async ({
  authenticated,
}) => {
  const { page, password, user } = authenticated;
  const newUsername = `${user.username}_new`;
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
    await changeUsername(page, password, `${user.username}_next`);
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

test("invalidates another session after changing the password", async ({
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

    await expect(secondPage).toHaveURL(AUTH_URL_REGEX);
    await expect(
      secondPage.getByText("The session has ended. Log in again"),
    ).toBeVisible();
  } finally {
    await secondContext.close();
  }
});

test("cancels either account-deletion confirmation without deleting", async ({
  authenticated,
}) => {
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

test("rejects incorrect credentials and then permanently deletes the account", async ({
  authenticated,
}) => {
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
  expect(loginResponse.status).toBe(404);
});

test("ends another active session after deleting the account", async ({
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
    await expect(secondPage).toHaveURL(AUTH_URL_REGEX);
    await expect(
      secondPage.getByText("The session has ended. Log in again"),
    ).toBeVisible();
  } finally {
    await secondContext.close();
  }
});
