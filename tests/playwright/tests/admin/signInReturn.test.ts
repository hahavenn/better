import { expect } from "@playwright/test";

import { USER_GROUP_IDS } from "~~/shared/constants/userGroups.js";

import ApiHelper from "~~/tests/helpers/api/index.js";
import GroupsHelper from "~~/tests/helpers/userGroups/index.js";
import UsersHelper from "~~/tests/helpers/users/index.js";
import { waitForNuxtHydration } from "~~/tests/playwright/helpers/settings.js";
import usernameFromSpec from "~~/tests/playwright/helpers/username.js";

import { test } from "~~/tests/playwright/fixtures/test.js";

test(
  "returns an administrator to the requested section after normal sign-in",
  {
    tag: [
      "@admin",
      "@auth",
    ],
  },
  async ({ page }, testInfo) => {
    const password = ApiHelper.generate();
    const username = usernameFromSpec(
      testInfo.file,
      String(testInfo.project.metadata["abbreviation"]),
    );
    const { user } = await UsersHelper.register({
      username,
      password,
    });
    await GroupsHelper.add(user.id, USER_GROUP_IDS.ADMIN);
    const destination = "/en/admin?source=auth";
    const resolvedDestination = "/en/admin/storage?source=auth";
    await page.goto(destination);
    await expect(page).toHaveURL(
      (url) =>
        url.pathname === "/en/auth" &&
        url.searchParams.get("backUrl") === destination,
    );
    await waitForNuxtHydration(page);
    await page
      .getByLabel("Username", {
        exact: true,
      })
      .fill(username);
    await page
      .getByLabel("Password", {
        exact: true,
      })
      .fill(password);
    await page
      .getByRole("form", {
        name: "Log in",
        exact: true,
      })
      .getByRole("button", {
        name: "Log in",
        exact: true,
      })
      .click();
    await expect(page).toHaveURL(
      (url) =>
        `${url.pathname}${url.search}${url.hash}` === resolvedDestination,
    );
    await expect(
      page.getByRole("heading", {
        level: 2,
        name: "Storage",
        exact: true,
      }),
    ).toBeVisible();
  },
);
