import { expect } from "@playwright/test";

import {
  DESKTOP_BREAKPOINT,
  waitForNuxtHydration,
} from "~~/tests/playwright/helpers/settings.js";

import { test } from "~~/tests/playwright/fixtures/test.js";

const APPLICATION_URL_REGEX = /\/en\/settings\/application\/?$/;
const NOTIFICATIONS_URL_REGEX = /\/en\/settings\/notifications\/?$/;

test("navigates between every settings section", async ({ authenticated }) => {
  const { page } = authenticated;
  await page.goto("/en/settings/account");
  await waitForNuxtHydration(page);
  if ((page.viewportSize()?.width ?? 0) >= DESKTOP_BREAKPOINT) {
    const navigation = page.getByRole("navigation", {
      name: "Settings sections",
    });
    const accountLink = navigation.getByRole("link", {
      exact: true,
      name: "Account",
    });
    const applicationLink = navigation.getByRole("link", {
      exact: true,
      name: "Application",
    });
    await expect(accountLink).toHaveAttribute("aria-current", "page");
    await applicationLink.click();
    await expect(page).toHaveURL(APPLICATION_URL_REGEX);
    await expect(
      page.getByRole("heading", {
        name: "Animations",
      }),
    ).toBeVisible();
    await expect(applicationLink).toHaveAttribute("aria-current", "page");
    const notificationsLink = navigation.getByRole("link", {
      exact: true,
      name: "Notifications",
    });
    await notificationsLink.click();
    await expect(page).toHaveURL(NOTIFICATIONS_URL_REGEX);
    await expect(
      page.getByRole("heading", {
        name: "Pop-up notifications",
      }),
    ).toBeVisible();
    await expect(notificationsLink).toHaveAttribute("aria-current", "page");
    return;
  }
  const selector = page.getByRole("combobox", {
    name: "Settings sections",
  });
  await expect(selector).toContainText("Settings: Account");
  await selector.click();
  await page
    .getByRole("option", {
      name: "Application",
    })
    .click();
  await expect(page).toHaveURL(APPLICATION_URL_REGEX);
  await expect(selector).toContainText("Settings: Application");
  await expect(
    page.getByRole("heading", {
      name: "Animations",
    }),
  ).toBeVisible();
  await selector.click();
  await page
    .getByRole("option", {
      name: "Notifications",
    })
    .click();
  await expect(page).toHaveURL(NOTIFICATIONS_URL_REGEX);
  await expect(selector).toContainText("Settings: Notifications");
  await expect(
    page.getByRole("heading", {
      name: "Pop-up notifications",
    }),
  ).toBeVisible();
});
