import type { Page } from "@playwright/test";
import { expect } from "@playwright/test";

import usernameFromSpec from "~~/tests/playwright/helpers/username.js";
import capture from "~~/tests/playwright/helpers/visual.js";

import { test } from "~~/tests/playwright/fixtures/test.js";

const HOME_URL_REGEX = /\/en\/?$/;
const PROFILE_URL_REGEX = /\/en\/profile\/?$/;

/**
 * Open the responsive header menu when the direct desktop controls are hidden.
 *
 * @param page - Current browser page
 */
async function openHeaderMenu(page: Page) {
  if ((page.viewportSize()?.width ?? 0) >= 1280) {
    return;
  }

  const trigger = page.locator('[data-action-log="app.menu.toggle"]');
  if ((await trigger.getAttribute("aria-expanded")) === "false") {
    await trigger.click();
  }
}

/**
 * Sign out through the profile's responsive navigation.
 *
 * @param page - Current profile page
 */
async function logoutFromProfile(page: Page) {
  if ((page.viewportSize()?.width ?? 0) < 1280) {
    await page
      .getByRole("button", {
        name: "Profile",
        exact: true,
      })
      .click();
  }
  await page
    .getByRole("button", {
      name: "Log out",
      exact: true,
    })
    .click();
}

/**
 * Locate the visible responsive header navigation link.
 *
 * @param page - Current browser page
 * @param name - Accessible link name
 * @return Visible link from the active header layout
 */
function headerLink(page: Page, name: string) {
  return page
    .getByRole("link", {
      name,
    })
    .filter({
      visible: true,
    });
}

test(
  "registers, opens the profile, and logs out",
  {
    tag: [
      "@auth",
      "@profile",
    ],
  },
  async ({ page }, testInfo) => {
    const baseUsername = usernameFromSpec(
      testInfo.file,
      String(testInfo.project.metadata["abbreviation"]),
    );
    const username = baseUsername.replace("pw_", "pw.").replace("_", "@");
    await page.goto("/en/auth");

    await expect(
      page.getByRole("heading", {
        name: "Log in",
      }),
    ).toBeVisible();
    await capture(page, "auth-form.png");

    await page.waitForFunction(() => {
      const nuxtRoot = document.querySelector("#__better");
      return nuxtRoot !== null && "__vue_app__" in nuxtRoot;
    });
    await page
      .getByRole("button", {
        name: "Registration",
      })
      .click();
    await expect(
      page.getByRole("heading", {
        name: "Registration",
      }),
    ).toBeFocused();

    await page.getByLabel("Username").fill(baseUsername);
    await page
      .getByLabel("Password", {
        exact: true,
      })
      .fill("playwright-password");
    await page.getByLabel("Confirm password").fill("different-password");
    await page
      .getByRole("button", {
        name: "Register",
      })
      .click();
    await expect(page.getByText("Passwords do not match")).toBeVisible();
    await capture(page, "auth-validation-error.png");

    await page.getByLabel("Username").fill(username);
    await page.getByLabel("Confirm password").fill("playwright-password");

    const registrationGate = Promise.withResolvers<void>();
    let registrationRequests = 0;
    await page.route("**/api/users/auth/register", async (route) => {
      registrationRequests += 1;
      await registrationGate.promise;
      await route.continue();
    });

    const registerButton = page.getByRole("button", {
      name: "Register",
    });
    const registration = registerButton.click();
    await expect(registerButton).toBeDisabled();
    await registerButton.evaluate((button: HTMLButtonElement) =>
      button.click(),
    );
    registrationGate.resolve();
    await registration;

    await expect(page).toHaveURL(HOME_URL_REGEX);
    expect(new URL(page.url()).protocol).toBe("https:");
    expect(await page.context().cookies(page.url())).toContainEqual(
      expect.objectContaining({
        httpOnly: true,
        name: "nuxt-auth-session",
        secure: true,
      }),
    );
    await openHeaderMenu(page);
    await expect(headerLink(page, "Go to profile page")).toContainText(
      username,
    );
    expect(registrationRequests).toBe(1);

    await headerLink(page, "Go to profile page").click();
    await expect(page).toHaveURL(PROFILE_URL_REGEX);
    await logoutFromProfile(page);

    await expect(page).toHaveURL(HOME_URL_REGEX);
    await openHeaderMenu(page);
    await expect(headerLink(page, "Go to authentication page")).toBeVisible();

    await headerLink(page, "Go to authentication page").click();
    await expect(
      page.getByRole("heading", {
        name: "Log in",
      }),
    ).toBeVisible();
    await expect(
      page.getByRole("button", {
        name: "Registration",
      }),
    ).toBeVisible();

    await page.getByLabel("Username").fill(username);
    await page
      .getByLabel("Password", {
        exact: true,
      })
      .fill("playwright-password");
    await page
      .getByRole("form", {
        name: "Log in",
      })
      .getByRole("button", {
        name: "Log in",
      })
      .click();

    await expect(page).toHaveURL(HOME_URL_REGEX);
    await openHeaderMenu(page);
    await expect(headerLink(page, "Go to profile page")).toContainText(
      username,
    );

    await headerLink(page, "Go to profile page").click();
    await logoutFromProfile(page);
    await expect(page).toHaveURL(HOME_URL_REGEX);
    await openHeaderMenu(page);
    await expect(headerLink(page, "Go to authentication page")).toBeVisible();
  },
);
