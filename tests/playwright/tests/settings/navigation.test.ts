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
    await expect(
      navigation.getByRole("link", {
        exact: true,
        name: "Change password",
      }),
    ).toBeVisible();
    await expect(
      navigation.getByRole("link", {
        exact: true,
        name: "Animations",
      }),
    ).toBeHidden();
    const popupPromise = page.context().waitForEvent("page");
    await applicationLink.click({
      modifiers: [
        "ControlOrMeta",
      ],
    });
    const popup = await popupPromise;
    await expect(popup).toHaveURL(APPLICATION_URL_REGEX);
    await popup.close();
    await expect(accountLink).toHaveAttribute("aria-current", "page");
    await applicationLink.press("Enter");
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
    await expect(
      navigation.getByRole("link", {
        exact: true,
        name: "Animations",
      }),
    ).toBeHidden();
    await expect(
      navigation.getByRole("link", {
        exact: true,
        name: "Pop-up notifications",
      }),
    ).toBeVisible();
    await page.setViewportSize({
      width: 390,
      height: 844,
    });
    const mobileTrigger = page.getByRole("button", {
      name: "Settings: Notifications",
    });
    await expect(mobileTrigger).toBeVisible();
    await mobileTrigger.click();
    const mobileNavigation = page.getByRole("navigation", {
      name: "Settings sections",
    });
    await expect(
      mobileNavigation.getByRole("link", {
        exact: true,
        name: "Change password",
      }),
    ).toBeVisible();
    await expect(
      mobileNavigation.getByRole("link", {
        exact: true,
        name: "Animations",
      }),
    ).toBeVisible();
    await page.setViewportSize({
      width: 1440,
      height: 900,
    });
    await expect(mobileTrigger).toBeHidden();
    await expect(
      navigation.getByRole("link", {
        exact: true,
        name: "Animations",
      }),
    ).toBeHidden();
    return;
  }
  const trigger = page.getByRole("button", {
    name: SETTINGS_TRIGGER_NAME_REGEX,
  });
  await expect(trigger).toHaveAccessibleName("Settings: Account");
  await trigger.press("Space");
  const panelId = await trigger.getAttribute("aria-controls");
  if (!panelId) {
    throw new Error("Settings navigation trigger must control a panel");
  }
  const panel = page.locator(`#${panelId}`);
  const navigation = panel.getByRole("navigation", {
    name: "Settings sections",
  });
  await navigation
    .getByRole("link", {
      exact: true,
      name: "Account",
    })
    .press("Enter");
  await expect(trigger).toHaveAttribute("aria-expanded", "false");
  await trigger.press("Space");
  await expect(
    navigation.getByRole("link", {
      exact: true,
      name: "Change password",
    }),
  ).toBeVisible();
  await expect(
    navigation.getByRole("link", {
      exact: true,
      name: "Animations",
    }),
  ).toBeVisible();
  await expect(
    navigation.getByRole("link", {
      exact: true,
      name: "Pop-up notifications",
    }),
  ).toBeVisible();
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
  await expect(trigger).toHaveAttribute("aria-expanded", "false");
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
  await expect(trigger).toHaveAttribute("aria-expanded", "false");
  await expect(
    page.getByRole("heading", {
      name: "Pop-up notifications",
    }),
  ).toBeVisible();
  await page.setViewportSize({
    width: 1440,
    height: 900,
  });
  await expect(trigger).toBeHidden();
  const desktopNavigation = page.getByRole("navigation", {
    name: "Settings sections",
  });
  await expect(
    desktopNavigation.getByRole("link", {
      exact: true,
      name: "Change password",
    }),
  ).toBeHidden();
  await expect(
    desktopNavigation.getByRole("link", {
      exact: true,
      name: "Animations",
    }),
  ).toBeHidden();
  await expect(
    desktopNavigation.getByRole("link", {
      exact: true,
      name: "Pop-up notifications",
    }),
  ).toBeVisible();
});
