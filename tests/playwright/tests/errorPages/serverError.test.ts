import { expect } from "@playwright/test";

import colors from "~~/tests/playwright/helpers/colors.js";
import expectErrorPageLayout from "~~/tests/playwright/helpers/errorPageLayout.js";
import capture from "~~/tests/playwright/helpers/visual.js";

import { test } from "~~/tests/playwright/fixtures/test.js";

test("renders localized server errors without overflow and recovers home", async ({
  page,
}) => {
  async function __checkLocale({
    locale,
    heading,
    guidance,
    home,
    spaces,
  }: {
    locale: string;
    heading: string;
    guidance: string;
    home: string;
    spaces: string;
  }) {
    const response = await page.goto(`/${locale}/__test/error_page`);
    expect(response?.status()).toBe(500);
    await expect(
      page.getByRole("heading", {
        name: heading,
        exact: true,
      }),
    ).toBeVisible();
    await expect(page).toHaveTitle(heading);
    await expect(page.getByRole("main")).toContainText(guidance);
    await expect(page.getByRole("main")).not.toContainText(
      "Error page preview",
    );
    const button = page.getByRole("button", {
      name: home,
      exact: true,
    });
    const neutral = await colors(page, {
      fill: "--plt-neutral-bg-default",
    });
    await expect(button).toHaveCSS("background-color", neutral.fill);
    await expectErrorPageLayout(page);
    await capture(page, `server-error-${locale}.png`);
    await button.focus();
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(
      (url) => url.pathname === `/${locale}` || url.pathname === `/${locale}/`,
    );
    await expect(
      page.getByRole("heading", {
        name: spaces,
        exact: true,
      }),
    ).toBeVisible();
    await expect(page.locator('[data-action-log="error.home"]')).toHaveCount(0);
  }
  await __checkLocale({
    locale: "en",
    heading: "Something went wrong :(",
    guidance: "Contact the administrator",
    home: "Go to the home page",
    spaces: "Spaces",
  });
  await __checkLocale({
    locale: "ru",
    heading: "Что-то пошло не так :(",
    guidance: "Сообщите администратору",
    home: "Перейти на главную",
    spaces: "Пространства",
  });
});
