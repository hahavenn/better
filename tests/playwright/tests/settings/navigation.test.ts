import { expect } from "@playwright/test";

import {
  DESKTOP_BREAKPOINT,
  waitForNuxtHydration,
} from "~~/tests/playwright/helpers/settings.js";

import { test } from "~~/tests/playwright/fixtures/test.js";

const APPLICATION_URL_REGEX = /\/en\/settings\/application\/?$/;
const NOTIFICATIONS_URL_REGEX = /\/en\/settings\/notifications\/?$/;
const SETTINGS_TRIGGER_NAME_REGEX = /^Settings:/;

test("navigates between every settings section", {
  tag: "@settings",
}, async ({ authenticated }) => {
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
  const trigger = page.getByRole("button", {
    name: SETTINGS_TRIGGER_NAME_REGEX,
  });
  await expect(trigger).toHaveAccessibleName("Settings: Account");
  await trigger.click();
  const panelId = await trigger.getAttribute("aria-controls");
  if (!panelId) {
    throw new Error("Settings navigation trigger must control a panel");
  }
  const panel = page.locator(`#${panelId}`);
  const navigation = panel.getByRole("navigation", {
    name: "Settings sections",
  });
  const triggerBox = await trigger.boundingBox();
  const panelBox = await panel.boundingBox();
  if (!(triggerBox && panelBox)) {
    throw new Error("Settings navigation trigger and panel must be visible");
  }
  expect(panelBox.x).toBeCloseTo(triggerBox.x, 0);
  expect(panelBox.width).toBeCloseTo(triggerBox.width, 0);

  await navigation
    .getByRole("link", {
      exact: true,
      name: "Application",
    })
    .click();
  await expect(page).toHaveURL(APPLICATION_URL_REGEX);
  await expect(trigger).toHaveAccessibleName("Settings: Application");
  await expect(
    page.getByRole("heading", {
      name: "Animations",
    }),
  ).toBeVisible();
  await trigger.click();
  await page
    .getByRole("navigation", {
      name: "Settings sections",
    })
    .getByRole("link", {
      exact: true,
      name: "Notifications",
    })
    .click();
  await expect(page).toHaveURL(NOTIFICATIONS_URL_REGEX);
  await expect(trigger).toHaveAccessibleName("Settings: Notifications");
  await expect(
    page.getByRole("heading", {
      name: "Pop-up notifications",
    }),
  ).toBeVisible();
});
