import { expect } from "@playwright/test";

import { waitForNuxtHydration } from "~~/tests/playwright/helpers/settings.js";

import { test } from "~~/tests/playwright/fixtures/test.js";

const RUSSIAN_ROUTE_REGEX = /\/ru\/?\?source=language#__better$/;

test("switches language from the responsive header and persists the choice", {
  tag: "@settings",
}, async ({ context, page }) => {
  await page.goto("/en?source=language#__better");
  await waitForNuxtHydration(page);
  await expect(page.locator("[aria-busy='true']")).toHaveCount(0);

  const isDesktop = (page.viewportSize()?.width ?? 0) >= 1280;

  if (isDesktop) {
    const select = page.getByRole("combobox", {
      name: "Select language",
    });
    await expect(select).toContainText("English");
    await select.click();
    await page
      .getByRole("option", {
        name: "Русский",
      })
      .click();
  } else {
    const menuTrigger = page.locator('[data-action-log="app.menu.toggle"]');
    await menuTrigger.click();
    const languageTrigger = page.locator('[data-action-log="language.open"]');
    await expect(languageTrigger).toContainText("Language · English");
    await languageTrigger.click();
    await page
      .getByRole("button", {
        name: "Русский",
      })
      .click();
    await expect(menuTrigger).toHaveAttribute("aria-expanded", "false");
  }

  await expect(page).toHaveURL(RUSSIAN_ROUTE_REGEX);

  if (isDesktop) {
    await expect(
      page.getByRole("combobox", {
        name: "Выбрать язык",
      }),
    ).toContainText("Русский");
  } else {
    const menuTrigger = page.locator('[data-action-log="app.menu.toggle"]');
    await menuTrigger.click();
    await expect(
      page.locator('[data-action-log="language.open"]'),
    ).toContainText("Язык · Русский");
    await menuTrigger.click();
  }

  await expect
    .poll(async () => {
      const localeCookie = (await context.cookies()).find(
        (cookie) => cookie.name === "i18n_redirected",
      );

      return localeCookie?.value;
    })
    .toBe("ru");

  await page.reload();
  await expect(page.locator("[aria-busy='true']")).toHaveCount(0);
  await expect(page).toHaveURL(RUSSIAN_ROUTE_REGEX);

  if (isDesktop) {
    await expect(
      page.getByRole("combobox", {
        name: "Выбрать язык",
      }),
    ).toContainText("Русский");
  } else {
    await page.locator('[data-action-log="app.menu.toggle"]').click();
    await expect(
      page.locator('[data-action-log="language.open"]'),
    ).toContainText("Язык · Русский");
  }
});
