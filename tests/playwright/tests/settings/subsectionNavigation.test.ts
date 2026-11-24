import { expect } from "@playwright/test";

import {
  DESKTOP_BREAKPOINT,
  waitForNuxtHydration,
} from "~~/tests/playwright/helpers/settings.js";

import { test } from "~~/tests/playwright/fixtures/test.js";

const PASSWORD_URL_REGEX = /\/en\/settings\/account\/?#change-password$/;
const DELETE_URL_REGEX = /\/en\/settings\/account\/?#delete-account$/;
const HYDRATION_MISMATCH_REGEX = /hydration.*mismatch/i;

test("navigates to account settings subsections", {
  tag: "@settings",
}, async ({ authenticated }) => {
  const { page } = authenticated;
  const hydrationMismatches: string[] = [];

  page.on("console", (message) => {
    if (HYDRATION_MISMATCH_REGEX.test(message.text())) {
      hydrationMismatches.push(message.text());
    }
  });

  await page.goto("/en/settings/account#change-password");
  await waitForNuxtHydration(page);

  const passwordHeading = page.getByRole("heading", {
    name: "Change password",
  });
  const navigation = page.getByRole("navigation", {
    name: "Settings sections",
  });

  await expect(page).toHaveURL(PASSWORD_URL_REGEX);
  await expect(passwordHeading).toBeInViewport();
  await passwordHeading.scrollIntoViewIfNeeded();
  expect(hydrationMismatches).toEqual([]);

  if ((page.viewportSize()?.width ?? 0) < DESKTOP_BREAKPOINT) {
    const trigger = page.getByRole("button", {
      name: "Settings: Account",
    });
    await expect(trigger).toBeVisible();
    await expect
      .poll(async () => {
        const headingBox = await passwordHeading.boundingBox();
        const navigationBox = await trigger.boundingBox();

        return headingBox && navigationBox
          ? headingBox.y - (navigationBox.y + navigationBox.height)
          : -1;
      })
      .toBeGreaterThanOrEqual(0);

    await trigger.click();
    const accountLink = navigation.getByRole("link", {
      exact: true,
      name: "Account",
    });
    const passwordLink = navigation.getByRole("link", {
      exact: true,
      name: "Change password",
    });
    const deleteLink = navigation.getByRole("link", {
      exact: true,
      name: "Delete account",
    });
    await expect(accountLink).toHaveAttribute("aria-current", "page");
    await expect(passwordLink).toHaveAttribute("aria-current", "location");

    await deleteLink.click();

    const deleteHeading = page.getByRole("heading", {
      name: "Delete account",
    });
    await expect(page).toHaveURL(DELETE_URL_REGEX);
    await expect(trigger).toHaveAttribute("aria-expanded", "false");
    await expect(deleteHeading).toBeInViewport();
    await deleteHeading.scrollIntoViewIfNeeded();
    await expect
      .poll(async () => {
        const headingBox = await deleteHeading.boundingBox();
        const navigationBox = await trigger.boundingBox();

        return headingBox && navigationBox
          ? headingBox.y - (navigationBox.y + navigationBox.height)
          : -1;
      })
      .toBeGreaterThanOrEqual(0);
    await trigger.press("Space");
    await navigation
      .getByRole("link", {
        exact: true,
        name: "Delete account",
      })
      .press("Enter");
    await expect(trigger).toHaveAttribute("aria-expanded", "false");
    await expect(page).toHaveURL(DELETE_URL_REGEX);
    return;
  }

  const accountLink = navigation.getByRole("link", {
    exact: true,
    name: "Account",
  });
  const passwordLink = navigation.getByRole("link", {
    exact: true,
    name: "Change password",
  });
  const deleteLink = navigation.getByRole("link", {
    exact: true,
    name: "Delete account",
  });

  await expect(accountLink).toHaveAttribute("aria-current", "page");
  await expect(passwordLink).toHaveAttribute("aria-current", "location");

  await deleteLink.click();

  await expect(page).toHaveURL(DELETE_URL_REGEX);
  await expect(
    page.getByRole("heading", {
      name: "Delete account",
    }),
  ).toBeInViewport();
  await expect(deleteLink).toHaveAttribute("aria-current", "location");
  await expect(passwordLink).not.toHaveAttribute("aria-current", "location");
  await expect(accountLink).toHaveAttribute("aria-current", "page");
});
