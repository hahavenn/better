import { expect } from "@playwright/test";

import { ACCOUNT_URL_REGEX } from "~~/tests/playwright/helpers/settings.js";
import capture from "~~/tests/playwright/helpers/visual.js";

import { test } from "~~/tests/playwright/fixtures/test.js";

test("matches the account settings layout", {
  tag: "@settings",
}, async ({ authenticated }) => {
  const { page } = authenticated;
  await page.goto("/en/settings/account");
  await expect(page).toHaveURL(ACCOUNT_URL_REGEX);
  await capture(page, "account-settings-page.png");
});
