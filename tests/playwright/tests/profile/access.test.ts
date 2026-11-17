import { expect } from "@playwright/test";

import UsersHelper from "~~/tests/helpers/users/index.js";
import { waitForNuxtHydration } from "~~/tests/playwright/helpers/settings.js";
import usernameFromSpec from "~~/tests/playwright/helpers/username.js";

import { test } from "~~/tests/playwright/fixtures/test.js";

const AUTH_URL = /\/en\/auth\?/;
const PROFILE_URL = /\/en\/profile\?tab=personal$/;

test(
  "returns an anonymous visitor to the requested profile after sign-in",
  {
    tag: [
      "@profile",
      "@auth",
    ],
  },
  async ({ page }, testInfo) => {
    const username = usernameFromSpec(
      testInfo.file,
      String(testInfo.project.metadata["abbreviation"]),
    );
    const password = "profile-test-password";
    await UsersHelper.register({
      username,
      password,
    });
    await page.goto("/en/profile?tab=personal");
    await expect(page).toHaveURL(AUTH_URL);
    await waitForNuxtHydration(page);
    expect(new URL(page.url()).searchParams.get("backUrl")).toBe(
      "/en/profile?tab=personal",
    );
    await expect(
      page.getByRole("img", {
        name: "Profile photo placeholder",
      }),
    ).toHaveCount(0);
    const form = page.getByRole("form", {
      name: "Log in",
      exact: true,
    });
    await form
      .getByLabel("Username", {
        exact: true,
      })
      .fill(username);
    await form
      .getByLabel("Password", {
        exact: true,
      })
      .fill(password);
    await form
      .getByRole("button", {
        name: "Log in",
        exact: true,
      })
      .click();
    await expect(page).toHaveURL(PROFILE_URL);
    await expect(
      page.getByRole("heading", {
        name: `Profile ${username}`,
        exact: true,
      }),
    ).toBeVisible();
  },
);
