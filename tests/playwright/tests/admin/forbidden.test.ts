import { expect } from "@playwright/test";

import { USER_GROUP_IDS } from "~~/shared/constants/userGroups.js";

import GroupsHelper from "~~/tests/helpers/userGroups/index.js";
import visual from "~~/tests/playwright/helpers/visual.js";

import { test } from "~~/tests/playwright/fixtures/test.js";

const HOME_URL_REGEX = /\/en\/?$/;

test("denies ordinary accounts and revokes administration without replacing their session", {
  tag: [
    "@admin",
  ],
}, async ({ authenticated }) => {
  const { page, user } = authenticated;
  const denied = await page.goto("/en/admin");
  expect(denied?.status()).toBe(403);
  await expect(
    page.getByRole("heading", {
      name: "Access denied",
      exact: true,
    }),
  ).toBeVisible();
  await expect(
    page.getByText("You don't have permission to view this page", {
      exact: true,
    }),
  ).toBeVisible();
  await expect(page.locator('[data-action-log="admin.open"]')).toHaveCount(0);
  await visual(page, "admin-forbidden.png");
  await page
    .getByRole("button", {
      name: "Go to the home page",
    })
    .click();
  await expect(page).toHaveURL(HOME_URL_REGEX);
  await GroupsHelper.add(user.id, USER_GROUP_IDS.ADMIN);
  const granted = await page.goto("/en/admin");
  expect(granted?.status()).toBe(200);
  await expect(
    page.getByRole("heading", {
      level: 2,
      name: "Overview",
      exact: true,
    }),
  ).toBeVisible();
  await GroupsHelper.remove(user.id, USER_GROUP_IDS.ADMIN);
  const revoked = await page.reload();
  expect(revoked?.status()).toBe(403);
  await expect(
    page.getByRole("heading", {
      name: "Access denied",
      exact: true,
    }),
  ).toBeVisible();
});
