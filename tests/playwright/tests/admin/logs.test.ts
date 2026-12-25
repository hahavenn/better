import { expect } from "@playwright/test";

import { USER_GROUP_IDS } from "~~/shared/constants/userGroups.js";

import ApiHelper from "~~/tests/helpers/api/index.js";
import GroupsHelper from "~~/tests/helpers/userGroups/index.js";

import { test } from "~~/tests/playwright/fixtures/test.js";

test("reads a complete private log on demand and checks package versions", {
  tag: "@admin",
}, async ({ authenticated }) => {
  const { page, user } = authenticated;
  await GroupsHelper.add(user.id, USER_GROUP_IDS.ADMIN);
  const message = ApiHelper.generate();
  expect(
    (
      await ApiHelper.fetch("/api/dev/log", {
        method: "POST",
        body: JSON.stringify({
          message,
        }),
      })
    ).status,
  ).toBe(204);
  await page.goto("/en/admin/logs");
  await page
    .getByRole("button", {
      name: "Dev",
      exact: true,
    })
    .click();
  await page.locator('[data-action-log="admin.logs.open"]').first().click();
  const dialog = page.getByRole("dialog");
  const summary = dialog
    .locator('[data-action-log="admin.logs.details"]')
    .filter({
      hasText: message,
    });
  await summary.click();
  await expect(
    dialog.locator("pre").filter({
      hasText: message,
    }),
  ).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(dialog).toHaveCount(0);
  await page.goto("/en/admin/project");
  await expect(
    page.getByText("Better 0.0.0", {
      exact: true,
    }),
  ).toBeVisible();
  await expect(
    page.getByRole("rowheader", {
      name: "nuxt",
      exact: true,
    }),
  ).toBeVisible();
  await expect(
    page.getByRole("rowheader", {
      name: "vitest",
      exact: true,
    }),
  ).toBeVisible();
});
