import { expect } from "@playwright/test";

import capture from "~~/tests/playwright/helpers/visual.js";

import { test } from "~~/tests/playwright/fixtures/test.js";

const HOME_URL_REGEX = /\/en\/?$/;

test("renders and recovers from an unknown route", async ({ page }) => {
  const response = await page.goto("/en/playwright-missing-page");

  expect(response?.status()).toBe(404);
  await expect(page.getByRole("banner")).toBeVisible();
  await expect(
    page.getByRole("link", {
      name: "Go to main page",
    }),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", {
      name: "Page not found :(",
    }),
  ).toBeVisible();

  const homeButton = page.locator('[data-action-log="error.home"]');
  await expect(homeButton).toHaveAccessibleName("Go to the home page");
  await capture(page, "not-found-page.png");

  await homeButton.click();

  await expect(page).toHaveURL(HOME_URL_REGEX);
  await expect(
    page.getByRole("heading", {
      name: "Workspaces",
    }),
  ).toBeVisible();
});
