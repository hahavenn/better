import { expect } from "@playwright/test";

import usernameFromSpec from "../helpers/username.js";
import capture from "../helpers/visual.js";

import { test } from "../fixtures/test.js";

const HOME_URL_REGEX = /\/en\/?$/;
const PROFILE_URL_REGEX = /\/en\/profile\/?$/;

test("registers, opens the profile, and logs out", async ({
  page,
}, testInfo) => {
  const username = usernameFromSpec(testInfo.file);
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

  await page.getByLabel("Username").fill(username);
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
  await registerButton.evaluate((button: HTMLButtonElement) => button.click());
  registrationGate.resolve();
  await registration;

  await expect(page).toHaveURL(HOME_URL_REGEX);
  await expect(page.getByText(username)).toBeVisible();
  expect(registrationRequests).toBe(1);

  await page
    .getByRole("link", {
      name: "Go to profile page",
    })
    .click();
  await expect(page).toHaveURL(PROFILE_URL_REGEX);
  await page
    .getByRole("button", {
      name: "Log out",
    })
    .click();

  await expect(page).toHaveURL(HOME_URL_REGEX);
  await expect(
    page.getByRole("link", {
      name: "Go to authentication page",
    }),
  ).toBeVisible();

  await page
    .getByRole("link", {
      name: "Go to authentication page",
    })
    .click();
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
  await expect(page.getByText(username)).toBeVisible();

  await page
    .getByRole("link", {
      name: "Go to profile page",
    })
    .click();
  await page
    .getByRole("button", {
      name: "Log out",
    })
    .click();
  await expect(page).toHaveURL(HOME_URL_REGEX);
  await expect(
    page.getByRole("link", {
      name: "Go to authentication page",
    }),
  ).toBeVisible();
});
