import type { Page } from "@playwright/test";
import { expect } from "@playwright/test";

import WorkspacesHelper from "~~/tests/helpers/workspaces/index.js";
import capture from "../helpers/visual.js";

import { test } from "../fixtures/test.js";

const ACCOUNT_URL_REGEX = /\/en\/settings\/account\/?$/;
const APPLICATION_URL_REGEX = /\/en\/settings\/application\/?$/;
const NOTIFICATIONS_URL_REGEX = /\/en\/settings\/notifications\/?$/;
const DISABLE_ANIMATIONS_NAME_REGEX = /^Disable animations on the site/;
const SUCCESS_TOASTS_NAME = "Show notifications about successful operations";
const DESKTOP_BREAKPOINT = 1280;
const OUTSIDE_RENDER_SLOT_WARNING =
  'Slot "default" invoked outside of the render function';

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

test("redirects the settings root before rendering the nested page", async ({
  authenticated,
}) => {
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

test("keeps the responsive header menu above the settings selector", async ({
  authenticated,
}) => {
  const { page } = authenticated;
  await page.goto("/en/settings/account");

  const mobileNavigation = page.locator(".mobile_navigation");
  if ((page.viewportSize()?.width ?? 0) >= DESKTOP_BREAKPOINT) {
    await expect(mobileNavigation).toBeHidden();
    return;
  }

  const menuTrigger = page.locator('[data-action-log="app.menu.toggle"]');
  await menuTrigger.click();

  const panelId = await menuTrigger.getAttribute("aria-controls");
  if (!panelId) {
    throw new Error("Header menu trigger must control a dropdown panel");
  }

  const menuPanel = page.locator(`#${panelId}`);
  await expect(menuPanel).toBeVisible();

  const menuIsOnTop = await menuPanel.evaluate(
    (panel, navigation) => {
      if (!(navigation instanceof HTMLElement)) {
        return false;
      }

      const panelRect = panel.getBoundingClientRect();
      const navigationRect = navigation.getBoundingClientRect();
      const left = Math.max(panelRect.left, navigationRect.left);
      const right = Math.min(panelRect.right, navigationRect.right);
      const top = Math.max(panelRect.top, navigationRect.top);
      const bottom = Math.min(panelRect.bottom, navigationRect.bottom);

      if (left >= right || top >= bottom) {
        return false;
      }

      const topElement = document.elementFromPoint(
        left + (right - left) / 2,
        top + (bottom - top) / 2,
      );

      return topElement !== null && panel.contains(topElement);
    },
    await mobileNavigation.elementHandle(),
  );

  expect(menuIsOnTop).toBe(true);
});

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
      page.getByRole("heading", {
        name: "Animations",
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
    page.locator(".active_section").getByText("Notifications", {
      exact: true,
    }),
  ).toBeVisible();
});

test("persists disabled animations and renders the setting during SSR", async ({
  authenticated,
}) => {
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
  const updateResponse = await updateResponsePromise;

  expect(updateResponse.status()).toBe(200);
  await expect(checkbox).toHaveAttribute("aria-checked", "true");
  await expect(page.locator("html")).toHaveAttribute(
    "data-animations-disabled",
    "true",
  );

  const response = await page.goto("/en/settings/application");
  const serverHtml = await response?.text();

  expect(serverHtml).toContain('data-animations-disabled="true"');
  await expect(checkbox).toHaveAttribute("aria-checked", "true");
});

test("does not show success toasts after they are disabled", async ({
  authenticated,
}) => {
  const { Cookie, page, user } = authenticated;
  await WorkspacesHelper.create(
    [
      WorkspacesHelper.createBaseData(user.id, {
        name: "Toast settings workspace",
      }),
    ],
    Cookie,
  );
  await page.goto("/en/settings/notifications");
  await waitForNuxtHydration(page);
  const checkbox = page.getByRole("checkbox", {
    name: SUCCESS_TOASTS_NAME,
  });

  await expect(checkbox).toHaveAttribute("aria-checked", "true");
  const updateResponsePromise = page.waitForResponse(
    (candidateResponse) =>
      candidateResponse.request().method() === "PATCH" &&
      candidateResponse.url().endsWith("/api/users/me/settings"),
  );
  await checkbox.click();
  expect((await updateResponsePromise).status()).toBe(200);
  await expect(checkbox).toHaveAttribute("aria-checked", "false");

  await page.reload();
  await expect(checkbox).toHaveAttribute("aria-checked", "false");
  await page.goto("/en");
  await page
    .getByRole("button", {
      name: "Delete workspace Toast settings workspace",
    })
    .click();
  await page
    .getByRole("alertdialog")
    .getByRole("button", {
      name: "Delete",
      exact: true,
    })
    .click();

  await expect(
    page.getByRole("heading", {
      name: "Toast settings workspace",
    }),
  ).toHaveCount(0);
  await expect(
    page.getByText("Workspace deleted", {
      exact: true,
    }),
  ).toHaveCount(0);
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

test("draws the container loading outline over its reserved border", async ({
  authenticated,
}) => {
  const { page } = authenticated;
  await page.goto("/en/settings/account");

  const container = page.locator(".settings_page > .ui_container");
  const geometry = await container.evaluate((element) => {
    element.classList.add("loading_outline");

    const borderWidth = Number.parseFloat(
      getComputedStyle(element).borderTopWidth,
    );
    const outline = getComputedStyle(element, "::after");

    return {
      borderWidth,
      left: Number.parseFloat(outline.left),
      top: Number.parseFloat(outline.top),
    };
  });

  expect(geometry.borderWidth).toBeGreaterThan(0);
  expect(geometry.left).toBe(-geometry.borderWidth);
  expect(geometry.top).toBe(-geometry.borderWidth);
});

test("matches the account settings layout", async ({ authenticated }) => {
  const { page } = authenticated;
  await page.goto("/en/settings/account");
  await expect(page).toHaveURL(ACCOUNT_URL_REGEX);

  await capture(page, "account-settings-page.png");
});
