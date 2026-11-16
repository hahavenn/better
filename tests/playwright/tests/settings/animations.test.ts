import { expect } from "@playwright/test";

import { waitForNuxtHydration } from "~~/tests/playwright/helpers/settings.js";

import { test } from "~~/tests/playwright/fixtures/test.js";

const DISABLE_ANIMATIONS_NAME_REGEX = /^Disable animations on the site/;

test("persists disabled animations and renders the setting during SSR", {
  tag: "@settings",
}, async ({ authenticated }) => {
  const { page } = authenticated;
  await page.goto("/en/settings/application");
  await waitForNuxtHydration(page);
  const checkbox = page.getByRole("checkbox", {
    name: DISABLE_ANIMATIONS_NAME_REGEX,
  });
  await expect(checkbox).toHaveAttribute("aria-checked", "false");
  const updateResponsePromise = page.waitForResponse(
    (candidateResponse) =>
      candidateResponse.request().method() === "PATCH" &&
      candidateResponse.url().endsWith("/api/users/me/settings"),
  );
  await checkbox.click();
  expect((await updateResponsePromise).status()).toBe(200);
  await expect(checkbox).toHaveAttribute("aria-checked", "true");
  await expect(page.locator("html")).toHaveAttribute(
    "data-animations-disabled",
    "true",
  );
  const response = await page.goto("/en/settings/application");
  expect(await response?.text()).toContain('data-animations-disabled="true"');
  await expect(checkbox).toHaveAttribute("aria-checked", "true");
});
