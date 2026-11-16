import { expect } from "@playwright/test";

import { ACCOUNT_URL_REGEX } from "~~/tests/playwright/helpers/settings.js";

import { test } from "~~/tests/playwright/fixtures/test.js";

const OUTSIDE_RENDER_SLOT_WARNING =
  'Slot "default" invoked outside of the render function';

test("redirects the settings root before rendering the nested page", {
  tag: "@settings",
}, async ({ authenticated }) => {
  const { page } = authenticated;
  const slotWarnings: string[] = [];
  page.on("console", (message) => {
    if (message.text().includes(OUTSIDE_RENDER_SLOT_WARNING)) {
      slotWarnings.push(message.text());
    }
  });
  await page.goto("/en/settings");
  await expect(page).toHaveURL(ACCOUNT_URL_REGEX);
  expect(slotWarnings).toEqual([]);
});
