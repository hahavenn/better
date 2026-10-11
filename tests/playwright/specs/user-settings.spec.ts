import type { Page } from "@playwright/test";
import { expect } from "@playwright/test";

import capture from "../helpers/visual.js";

import { test } from "../fixtures/test.js";

const ACCOUNT_URL_REGEX = /\/en\/settings\/account\/?$/;
const APPLICATION_URL_REGEX = /\/en\/settings\/application\/?$/;
const NOTIFICATIONS_URL_REGEX = /\/en\/settings\/notifications\/?$/;
const DESKTOP_BREAKPOINT = 1280;

/**
 * Wait until Nuxt has hydrated the server-rendered page.
 *
 * @param page - Current browser page
 */
async function waitForNuxtHydration(page: Page) {
  await page.waitForFunction(() => {
    const nuxtRoot = document.querySelector("#__better");
    return nuxtRoot !== null && "__vue_app__" in nuxtRoot;
  });
}

test("navigates between every settings section", async ({ authenticated }) => {
  const { page } = authenticated;
  await page.goto("/en/settings/account");
  await waitForNuxtHydration(page);

  if ((page.viewportSize()?.width ?? 0) >= DESKTOP_BREAKPOINT) {
    const navigation = page.getByRole("navigation", {
      name: "Settings sections",
    });
    const accountLink = navigation.getByRole("link", {
      name: "Account",
    });
    const applicationLink = navigation.getByRole("link", {
      name: "Application",
    });

    await expect(accountLink).toHaveAttribute("aria-current", "page");
    await applicationLink.click();
    await expect(page).toHaveURL(APPLICATION_URL_REGEX);
    await expect(
      page.locator(".active_section").getByText("Application", {
        exact: true,
      }),
    ).toBeVisible();
    await expect(applicationLink).toHaveAttribute("aria-current", "page");

    const notificationsLink = navigation.getByRole("link", {
      name: "Notifications",
    });
    await notificationsLink.click();
    await expect(page).toHaveURL(NOTIFICATIONS_URL_REGEX);
    await expect(
      page.locator(".active_section").getByText("Notifications", {
        exact: true,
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
    page.locator(".active_section").getByText("Application", {
      exact: true,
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
    page.locator(".active_section").getByText("Notifications", {
      exact: true,
    }),
  ).toBeVisible();
});

test("keeps the responsive settings navigation sticky while scrolling", async ({
  authenticated,
}) => {
  const { page } = authenticated;
  await page.goto("/en/settings/account");

  const navigation =
    (page.viewportSize()?.width ?? 0) >= DESKTOP_BREAKPOINT
      ? page.locator(".desktop_navigation")
      : page.locator(".mobile_navigation");
  await expect(navigation).toBeVisible();
  const topBeforeScroll = await navigation.evaluate(
    (element) => element.getBoundingClientRect().top,
  );

  await page.addStyleTag({
    content:
      ".section_content::after { content: ''; display: block; height: 150vh; }",
  });
  await page.evaluate(() => window.scrollTo(0, 600));

  await expect
    .poll(() =>
      navigation.evaluate((element) => element.getBoundingClientRect().top),
    )
    .toBeCloseTo(topBeforeScroll, 0);
});

test("matches the account settings layout", async ({ authenticated }) => {
  const { page } = authenticated;
  await page.goto("/en/settings/account");
  await expect(page).toHaveURL(ACCOUNT_URL_REGEX);

  await capture(page, "account-settings-page.png");
});
