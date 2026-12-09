import { expect } from "@playwright/test";

import colors from "~~/tests/playwright/helpers/colors.js";
import expectErrorPageLayout from "~~/tests/playwright/helpers/errorPageLayout.js";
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
  await expect(page).toHaveTitle("Page not found :(");
  await expect(page.getByRole("main")).not.toContainText(
    "A server error occurred",
  );
  const neutral = await colors(page, {
    fill: "--plt-neutral-bg-default",
  });
  await expect(homeButton).toHaveCSS("background-color", neutral.fill);
  await expectErrorPageLayout(page);
  await capture(page, "not-found-page.png");

  await homeButton.click();

  await expect(page).toHaveURL(HOME_URL_REGEX);
  await expect(
    page.getByRole("heading", {
      name: "Spaces",
    }),
  ).toBeVisible();

  const preview = await page.goto("/ru/__test/not_found_page");
  expect(preview?.status()).toBe(404);
  await expect(
    page.getByRole("heading", {
      name: "Страница не найдена :(",
      exact: true,
    }),
  ).toBeVisible();
  await expect(page).toHaveTitle("Страница не найдена :(");
  await expectErrorPageLayout(page);
  await capture(page, "not-found-page-ru.png");
  await page
    .getByRole("button", {
      name: "Перейти на главную",
      exact: true,
    })
    .click();
  await expect(page).toHaveURL(
    (url) => url.pathname === "/ru" || url.pathname === "/ru/",
  );
  await expect(
    page.getByRole("heading", {
      name: "Пространства",
      exact: true,
    }),
  ).toBeVisible();
});
