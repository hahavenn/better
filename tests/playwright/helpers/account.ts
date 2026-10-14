import type { BrowserContext, Page } from "@playwright/test";
import { expect } from "@playwright/test";

/**
 * Wait until Nuxt has hydrated the server-rendered page.
 *
 * @param page - Current browser page
 */
export async function waitForNuxtHydration(page: Page) {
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
export async function installSessionCookie(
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
export async function changeUsername(
  page: Page,
  password: string,
  username: string,
) {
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
 * Open both account-deletion confirmation steps.
 *
 * @param page - Authenticated account settings page
 * @return Credentials confirmation dialog
 */
export async function openAccountDeletionDialog(page: Page) {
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
