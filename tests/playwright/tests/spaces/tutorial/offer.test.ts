import { expect } from "@playwright/test";

import UserSettingsHelper from "~~/tests/helpers/userSettings/index.js";
import { waitForNuxtHydration } from "~~/tests/playwright/helpers/settings.js";
import capture from "~~/tests/playwright/helpers/visual.js";

import { test } from "~~/tests/playwright/fixtures/test.js";

const HOME_ROUTE_REGEX = /\/en\/?\?space=[\da-f-]+$/;

test("offers, declines, remembers, and manually restarts the Notes tutorial", {
  tag: [
    "@space/notes",
    "@spaces",
  ],
}, async ({ authenticated }) => {
  const { Cookie, page } = authenticated;
  await UserSettingsHelper.update(Cookie, {
    acknowledgedSpaceCreationTutorial: true,
  });
  await page.goto("/en");
  await waitForNuxtHydration(page);
  await page.locator('[data-action-log="space.create.open"]:visible').click();
  await page.getByLabel("Name").fill("Tutorial offer space");
  await page
    .getByRole("combobox", {
      name: "Type",
    })
    .click();
  await page
    .getByRole("option", {
      name: "Notes",
    })
    .click();
  await page
    .getByRole("button", {
      exact: true,
      name: "Create",
    })
    .click();
  await expect(page).toHaveURL(HOME_ROUTE_REGEX);

  const offer = page.getByRole("region", {
    name: "Tutorial offer",
  });
  await expect(offer).toBeVisible();
  await expect(offer).toContainText("Would you like a quick tour?");
  await expect(
    page.getByRole("button", {
      name: "Add note",
    }),
  ).toBeEnabled();
  await page.mouse.move(0, 0);
  await capture(page, "tutorial-offer.png");

  await offer
    .getByRole("button", {
      name: "Not now",
    })
    .click();
  await expect(offer).toBeHidden();

  await page.reload();
  await expect(offer).toHaveCount(0);
  await page
    .getByRole("button", {
      name: "Space actions",
    })
    .click();
  await page
    .getByRole("button", {
      name: "Start tutorial",
    })
    .click();
  const tutorial = page.getByRole("dialog", {
    name: "Add a note",
  });
  await expect(tutorial).toBeVisible();
  await tutorial
    .getByRole("button", {
      name: "Close",
    })
    .click();
  await expect(tutorial).toBeHidden();

  await page.goto("/en");
  await waitForNuxtHydration(page);
  await page.locator('[data-action-log="space.create.open"]:visible').click();
  await page.getByLabel("Name").fill("Second Notes space");
  await page
    .getByRole("combobox", {
      name: "Type",
    })
    .click();
  await page
    .getByRole("option", {
      name: "Notes",
    })
    .click();
  await page
    .getByRole("button", {
      exact: true,
      name: "Create",
    })
    .click();
  await expect(page).toHaveURL(HOME_ROUTE_REGEX);
  await expect(
    page.getByRole("heading", {
      name: "Second Notes space",
    }),
  ).toBeVisible();
  await expect(offer).toHaveCount(0);
});
