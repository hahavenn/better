import { expect } from "@playwright/test";

import { ACCOUNT_URL_REGEX } from "~~/tests/playwright/helpers/settings.js";
import subsectionGap from "~~/tests/playwright/helpers/subsectionGap.js";
import capture from "~~/tests/playwright/helpers/visual.js";

import { test } from "~~/tests/playwright/fixtures/test.js";

test("matches the account settings layout", {
  tag: "@settings",
}, async ({ authenticated }) => {
  const { page } = authenticated;
  await page.goto("/en/settings/account");
  await expect(page).toHaveURL(ACCOUNT_URL_REGEX);
  await expect(
    page.getByRole("heading", {
      exact: true,
      name: "Settings",
      level: 1,
    }),
  ).toHaveCount(1);
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth,
    ),
  ).toBe(true);
  await capture(page, "account-settings-page.png");
  await subsectionGap(
    page.locator("#change-username"),
    page.locator("#change-password"),
    true,
  );
});
